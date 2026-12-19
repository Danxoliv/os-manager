// Números do painel, calculados sobre as ordens já carregadas.
type Ordem = { status: string; aberta_em: { toDate(): Date }; concluida_em: { toDate(): Date } | null };

const dia = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" });

export function duracao(ms: number) {
  const minutos = Math.round(ms / 60000);
  if (minutos < 60) return `${minutos} min`;
  if (minutos < 1440) return `${Math.floor(minutos / 60)} h ${minutos % 60} min`;
  return `${Math.floor(minutos / 1440)} d ${Math.floor((minutos % 1440) / 60)} h`;
}

export function resumir(ordens: Ordem[], agora = new Date()) {
  const concluidas = ordens.filter((o) => o.concluida_em);
  const tempos = concluidas.map((o) => o.concluida_em!.toDate().getTime() - o.aberta_em.toDate().getTime());
  return {
    abertas: ordens.filter((o) => o.status === "aberta").length,
    hoje: concluidas.filter((o) => dia.format(o.concluida_em!.toDate()) === dia.format(agora)).length,
    tempoMedio: tempos.length ? duracao(tempos.reduce((a, b) => a + b, 0) / tempos.length) : "—",
  };
}
