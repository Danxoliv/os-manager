import type { OrdemServico } from "./types";

const formato = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  dateStyle: "short",
  timeStyle: "short",
});

export const formatarData = (t: { toDate(): Date } | null | undefined) => (t ? formato.format(t.toDate()) : "—");

export const SETOR = "900 MANUTENÇÃO";
// Código do AGREGADOS ainda desconhecido: preencher aqui quando souber.
export const CLASSIFICACOES = [
  { codigo: "901", nome: "FROTA" },
  { codigo: null, nome: "AGREGADOS" },
] as const;
export const rotuloClassificacao = (c: { codigo: string | null; nome: string }) => (c.codigo ? `${c.codigo} ${c.nome}` : c.nome);

// Ordem das abas da tela de OS do ERP; campos opcionais vazios são omitidos.
export const camposErp = (os: OrdemServico): [string, string][] => {
  const itens = os.itens ?? [];
  const campos: [string, string][] = [
    ["OS", String(os.numero)],
    ["Manutenção", os.manutencao ?? ""],
    ["Data/Hora Entrada", os.entrada ? formatarData(os.entrada) : ""],
    ["Prev. Entrega", os.previsao ? formatarData(os.previsao) : ""],
    ["Placa", os.placa],
    ...(os.carretas ?? []).map((c, i): [string, string] => [`Placa ${i + 2}`, c]),
    ["KM", os.km == null ? "" : String(os.km)],
    ["Motorista", os.motorista],
    ["Setor", SETOR],
    ["Classificação", os.classificacao ? rotuloClassificacao(os.classificacao) : ""],
    ["Box", os.box ?? ""],
    ["Observações", os.observacoes ?? ""],
    ...(itens.length
      ? itens.flatMap((i): [string, string][] => [[`Item ${i.ordem}`, i.setor ? `${i.descricao} (${i.setor})` : i.descricao], [`Obs. item ${i.ordem}`, i.obs ?? ""]])
      : [["Problema", os.problema] as [string, string]]),
    ["Serviço realizado", os.servico_realizado ?? ""],
    ["Abertura", formatarData(os.aberta_em)],
    ["Conclusão", formatarData(os.concluida_em)],
  ];
  // "Serviço realizado" e "Conclusão" ficam (a tela filtra); só os opcionais vazios saem.
  const sempre = ["OS", "Placa", "Motorista", "Serviço realizado", "Abertura", "Conclusão"];
  return campos.filter(([nome, v]) => v !== "" || sempre.includes(nome));
};

export const textoErp = (os: OrdemServico) =>
  camposErp(os)
    .map(([nome, valor]) => `${nome}: ${valor}`)
    .join("\n");
