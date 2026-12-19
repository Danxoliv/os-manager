import Papa from "papaparse";
import type { Cadastro, OrdemHistorica } from "./types";

// CSV salvo pelo Excel no Brasil costuma vir em windows-1252, não em UTF-8.
export function decodificar(bytes: ArrayBuffer): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

// O ERP exporta os mesmos campos com nomes diferentes conforme o relatório.
const sinonimos: Record<string, string> = {
  status: "status da os",
  "placa cavalo": "placa do cavalo",
  "placa carreta 1": "carreta 1",
  "placa carreta 2": "carreta 2",
  "placa dolly": "dolly",
};

const cabecalho = (h: string) => {
  const nome = h.normalize("NFD").replace(/\p{M}/gu, "").trim().replace(/\s+/g, " ").toLowerCase();
  return sinonimos[nome] ?? nome;
};

// Só as colunas lidas pelas funções abaixo saem daqui: o CPF é descartado.
function lerLinhas(texto: string, obrigatorias: string[]) {
  const { data, meta } = Papa.parse<Record<string, string>>(texto, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: cabecalho,
  });
  const faltando = obrigatorias.filter((c) => !meta.fields?.includes(c));
  if (faltando.length) throw new Error(`Coluna não encontrada no CSV: ${faltando.join(", ")}`);
  return data;
}

const normalizarPlaca = (v?: string) => (v ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const normalizarNome = (v?: string) => (v ?? "").normalize("NFC").trim().replace(/\s+/g, " ");
// Texto livre pode ter CPF digitado à mão.
const textoLivre = (v?: string) => (v ?? "").trim().replace(/\d{3}\.?\d{3}\.?\d{3}-?\d{2}/g, "[CPF]").slice(0, 2000);

export function extrairCadastros(texto: string) {
  const data = lerLinhas(texto, ["placa do cavalo", "motorista"]);

  const unicos = new Map<string, Cadastro & { id: string }>();
  let ignoradas = 0;
  for (const linha of data) {
    const placa = normalizarPlaca(linha["placa do cavalo"]);
    const motorista = normalizarNome(linha["motorista"]);
    // O limite de tamanho evita que uma linha quebrada estoure o id do documento.
    if (!placa || !motorista || placa.length > 10 || motorista.length > 100) {
      ignoradas++;
      continue;
    }
    // Id determinístico: reimportar o mesmo arquivo não duplica cadastros.
    const id = encodeURIComponent(`${placa}|${motorista.toLocaleUpperCase("pt-BR")}`);
    if (!unicos.has(id)) unicos.set(id, { id, placa, motorista });
  }
  return { cadastros: [...unicos.values()], ignoradas };
}

const extras = [
  ["liberada", "data de liberacao"],
  ["tipo", "tipo da os"],
  ["setor", "setor"],
  ["descricao", "descricao"],
  ["execucao", "execucao"],
  ["observacoes", "observacoes"],
  ["veiculo", "veiculo da os"],
] as const;

// Ordens antigas do ERP. O CPF não é copiado.
export function extrairHistorico(texto: string) {
  const data = lerLinhas(texto, ["os", "data de abertura", "status da os", "placa do cavalo", "motorista"]);
  const ordens = new Map<string, OrdemHistorica & { id: string }>();
  let ignoradas = 0;
  for (const linha of data) {
    const os = (linha["os"] ?? "").trim();
    const aberta = (linha["data de abertura"] ?? "").trim();
    if (!os || os.length > 30 || !/^\d{4}-\d{2}-\d{2}( \d{2}:\d{2}(:\d{2})?)?$/.test(aberta)) {
      ignoradas++;
      continue;
    }
    const ordem: OrdemHistorica & { id: string } = {
      id: encodeURIComponent(os),
      os,
      numero: os.split("|").pop()!, // "12|3456" -> "3456", para a busca
      aberta,
      status: (linha["status da os"] ?? "").trim(),
      placa: normalizarPlaca(linha["placa do cavalo"]),
      carretas: ["carreta 1", "carreta 2", "dolly"].map((c) => normalizarPlaca(linha[c])).filter(Boolean),
      motorista: normalizarNome(linha["motorista"]),
    };
    for (const [campo, coluna] of extras) {
      const valor = textoLivre(linha[coluna]);
      if (valor) ordem[campo] = valor;
    }
    ordens.set(os, ordem);
  }
  return { ordens: [...ordens.values()], ignoradas };
}
