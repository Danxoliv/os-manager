import type { Firestore } from "firebase-admin/firestore";
import type { Cadastro } from "./types";

const chave = (c: Cadastro) => encodeURIComponent(`${c.placa}|${c.motorista.toLocaleUpperCase("pt-BR")}`);

// Grava só os pares que ainda não existem: reimportar quase não gasta a cota diária de gravações.
// shortcut: o resumo cabe até ~15 mil pares (limite de 1 MB); acima disso, dividir.
export async function gravarCadastros(db: Firestore, cadastros: (Cadastro & { id: string })[]) {
  const resumo = db.doc("resumos/cadastros");
  const pares: Cadastro[] = (await resumo.get()).get("pares") ?? [];
  const conhecidos = new Set(pares.map(chave));
  const novos = cadastros.filter((c) => !conhecidos.has(c.id));
  for (let i = 0; i < novos.length; i += 500) {
    const lote = db.batch();
    for (const { id, placa, motorista } of novos.slice(i, i + 500)) {
      lote.set(db.collection("cadastros").doc(id), { placa, motorista });
    }
    await lote.commit();
  }
  // O resumo vai por último: se algo falhar antes, importar de novo conserta.
  if (novos.length) await resumo.set({ pares: [...pares, ...novos.map(({ placa, motorista }) => ({ placa, motorista }))] });
  return novos.length;
}
