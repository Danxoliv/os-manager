import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { decodificar, extrairCadastros } from "@/lib/csv";
import { lerOsErp } from "@/lib/erp-csv";
import { adminApp } from "@/lib/firebase-admin";
import { gravarCadastros } from "@/lib/gravar-cadastros";
import { recusarSemPapel } from "@/lib/autorizacao";
import { planoSincronizacao } from "@/lib/sincronizar";

const LIMITE = 4 * 1024 * 1024; // a Vercel recusa corpos acima de 4,5 MB

const erro = (mensagem: string, status: number) => Response.json({ erro: mensagem }, { status });

export async function POST(request: Request) {
  const recusa = await recusarSemPapel(request, "gestor");
  if (recusa) return recusa;

  const form = await request.formData().catch(() => null);
  const arquivo = form?.get("arquivo");
  const sincronizar = form?.get("abertas") === "1"; // relatório de OS em andamento do ERP
  if (!(arquivo instanceof File)) return erro("Envie um arquivo CSV.", 400);
  if (arquivo.size > LIMITE) return erro("Arquivo acima de 4 MB.", 413);

  let resultado;
  let erp;
  try {
    const texto = decodificar(await arquivo.arrayBuffer());
    if (sincronizar) erp = lerOsErp(texto);
    else resultado = extrairCadastros(texto);
  } catch (e) {
    return erro((e as Error).message, 400);
  }

  try {
    const db = getFirestore(adminApp());

    if (erp) {
      const colecao = db.collection("ordens_servico");
      // Abertas daqui + as que o ERP lista (para não recriar nem reabrir uma OS já concluída na oficina).
      const docs = new Map<string, FirebaseFirestore.DocumentSnapshot>((await colecao.where("status", "==", "aberta").get()).docs.map((d) => [d.id, d]));
      const faltam = erp.abertas.filter((o) => !docs.has(o.id)).map((o) => colecao.doc(o.id));
      if (faltam.length) (await db.getAll(...faltam, { fieldMask: ["status"] })).forEach((d) => d.exists && docs.set(d.id, d));
      const plano = planoSincronizacao(erp, [...docs.values()].map((d) => ({ id: d.id, status: d.get("status"), itens: d.get("itens") })));
      if (plano.erro) return erro(plano.erro, 422);

      const escritas = [
        ...plano.criar.map(({ id, ...os }) => (l: FirebaseFirestore.WriteBatch) => l.create(colecao.doc(id), os)),
        // Só marca como encerrada: itens e serviço feitos pela oficina ficam como estão.
        ...plano.fechar.map((id) => (l: FirebaseFirestore.WriteBatch) =>
          l.update(colecao.doc(id), { status: "concluida", concluida_em: FieldValue.serverTimestamp(), encerrada_no_erp: true })),
        ...plano.atualizar.map(({ id, dados }) => (l: FirebaseFirestore.WriteBatch) => l.update(colecao.doc(id), dados)),
      ];
      for (let i = 0; i < escritas.length; i += 400) {
        const lote = db.batch();
        escritas.slice(i, i + 400).forEach((escrever) => escrever(lote));
        await lote.commit();
      }
      return Response.json({ novas: plano.criar.length, fechadas: plano.fechar.length, atualizadas: plano.atualizar.length, sem_info: plano.sem_info });
    }

    const { cadastros, ignoradas } = resultado!;
    const novos = await gravarCadastros(db, cadastros);
    return Response.json({ importados: cadastros.length, novos, ignoradas });
  } catch (e) {
    console.error("Falha ao gravar cadastros:", (e as Error).message);
    return erro("Não foi possível gravar no banco. Tente importar de novo.", 500);
  }
}
