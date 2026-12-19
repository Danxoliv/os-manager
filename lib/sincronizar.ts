// Compara o relatório do ERP com o que já está no banco. Independente de CSV: o programa
// de sincronização com o banco do ERP vai reutilizar esta função.
type Item = { ordem: number; codigo?: string | null; descricao: string; feito: boolean; feito_em?: unknown; obs?: string };
type Doc = { id: string; itens?: Item[] };
type Existente = { id: string; status: string; itens?: Item[] };

const chave = (i: Item) => `${i.codigo ?? ""}|${i.descricao}`;

export function planoSincronizacao<T extends Doc>(erp: { abertas: T[]; concluidas: Set<string>; simples?: boolean }, existentes: Existente[]) {
  const { abertas, concluidas } = erp;
  if (!abertas.length && !concluidas.size)
    return { criar: [] as T[], fechar: [] as string[], atualizar: [] as { id: string; dados: Record<string, unknown> }[], sem_info: 0, erro: "Nenhuma OS no arquivo. Confira se é o relatório certo." };

  const noBanco = new Map(existentes.map((e) => [e.id, e]));
  const naLista = new Set([...abertas.map((o) => o.id), ...concluidas]);
  const criar: T[] = [];
  const atualizar: { id: string; dados: Record<string, unknown> }[] = [];
  for (const o of abertas) {
    const e = noBanco.get(o.id);
    if (!e) criar.push(o);
    // OS concluída no app nunca é reaberta nem recriada.
    // Relatório simples tem menos dados: só cria, não sobrescreve KM, box, itens etc. das que já existem.
    else if (e.status === "aberta" && !erp.simples) {
      // O que a oficina já marcou como feito, e suas observações, continuam (mesmo código e descrição).
      const feitos = new Map((e.itens ?? []).filter((i) => i.feito || i.obs).map((i) => [chave(i), i]));
      const dados: Record<string, unknown> = { ...o };
      // Nunca mexe em identidade, status, datas de abertura/conclusão nem no serviço realizado.
      for (const k of ["id", "status", "aberta_em", "concluida_em", "servico_realizado"]) delete dados[k];
      if (o.itens) dados.itens = o.itens.map((i) => {
        const antes = feitos.get(chave(i));
        if (!antes) return i;
        return { ...i, ...(antes.feito && { feito: true, feito_em: antes.feito_em ?? null }), ...(antes.obs && { obs: antes.obs }) };
      });
      atualizar.push({ id: o.id, dados });
    }
  }
  const abertasAqui = existentes.filter((e) => e.id.startsWith("erp") && e.status === "aberta");
  const fechar = abertasAqui.filter((e) => concluidas.has(e.id)).map((e) => e.id);
  const sem_info = abertasAqui.filter((e) => !naLista.has(e.id)).length;
  return { criar, fechar, atualizar, sem_info, erro: undefined };
}
