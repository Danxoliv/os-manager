import { getFirestore } from "firebase-admin/firestore";
import { getMessaging } from "firebase-admin/messaging";
import { recusarSemPapel } from "@/lib/autorizacao";
import { adminApp } from "@/lib/firebase-admin";
import { podeAcessar } from "@/lib/papel";

const erro = (mensagem: string, status: number) => Response.json({ erro: mensagem }, { status });
const EXPIRADOS = ["messaging/installation-id-not-registered", "messaging/registration-token-not-registered"];

// Recebe só o id: o texto do aviso é montado aqui, a partir do que está no banco.
export async function POST(request: Request) {
  const recusa = await recusarSemPapel(request, "oficina");
  if (recusa) return recusa;

  const { id } = await request.json().catch(() => ({}));
  if (typeof id !== "string" || !/^[A-Za-z0-9]{1,64}$/.test(id)) return erro("OS inválida.", 400);

  try {
    const db = getFirestore(adminApp());
    const os = await db.collection("ordens_servico").doc(id).get();
    if (os.get("status") !== "concluida") return erro("Essa OS não está concluída.", 409);

    // Só quem hoje tem o papel de gestor recebe, mesmo que o aparelho tenha sido registrado antes.
    const [dispositivos, acl] = await Promise.all([db.collection("dispositivos").get(), db.collection("acl").get()]);
    const liberados = new Set(acl.docs.filter((d) => podeAcessar(d.get("role"), "gestor")).map((d) => d.id));
    const alvos = dispositivos.docs.filter((d) => liberados.has(d.get("email")));
    if (!alvos.length) return Response.json({ enviados: 0 });

    const origem = new URL(request.url).origin;
    const resultado = await getMessaging(adminApp()).sendEachForMulticast({
      // shortcut: até 500 aparelhos por envio; hoje são poucos.
      fids: alvos.map((d) => d.id),
      notification: { title: `OS ${os.get("numero")} concluída`, body: `${os.get("placa")} · ${os.get("motorista")}` },
      // O FCM só aceita link https; em localhost o aviso vai sem link.
      ...(origem.startsWith("https:") && { webpush: { fcmOptions: { link: `${origem}/gestor` } } }),
    });

    await Promise.all(
      resultado.responses.map((r, i) => {
        if (r.success) return;
        if (EXPIRADOS.includes(r.error!.code)) return alvos[i].ref.delete();
        console.error("Falha no push:", r.error!.code);
      }),
    );
    console.log(`Push: ${resultado.successCount} enviados, ${resultado.failureCount} falhas`);
    return Response.json({ enviados: resultado.successCount, falhas: resultado.failureCount });
  } catch (e) {
    console.error("Falha ao notificar:", (e as Error).message);
    return erro("Não foi possível enviar o aviso.", 500);
  }
}
