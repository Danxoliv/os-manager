import Papa from "papaparse";

export type ItemErp = { ordem: number; codigo: string | null; descricao: string; setor: string; horas: null; feito: boolean; feito_em: null };

export type OsErp = {
  id: string;
  numero: number;
  os_erp: string;
  placa: string;
  motorista: string;
  status: "aberta";
  aberta_em: Date;
  entrada: Date;
  previsao: Date | null;
  km: number | null;
  concluida_em: null;
  servico_realizado: null;
  problema: string;
  itens?: ItemErp[];
  carretas?: string[];
  classificacao?: { codigo: string | null; nome: string };
  box?: string;
  observacoes?: string;
};

const norm = (h: string) => h.normalize("NFD").replace(/\p{M}/gu, "").trim().replace(/\s+/g, " ").toLowerCase();
const placa = (v?: string) => (v ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
// O relatório traz o horário de Brasília.
const data = (v?: string) => {
  const d = new Date(`${(v ?? "").trim().replace(" ", "T")}-03:00`);
  return isNaN(d.getTime()) ? null : d;
};

// Relatório "OS andamento + encerradas" do ERP: uma linha por procedimento.
export function lerOsErp(texto: string) {
  const { data: linhas, meta } = Papa.parse<Record<string, string>>(texto.replace(/^﻿/, ""), {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: norm,
  });
  // Relatório simples "OS em aberto" (só abertas, um serviço por linha): vira o formato completo.
  const simples = !!meta.fields?.includes("os") && !!meta.fields.includes("data de abertura");
  if (simples) {
    for (const l of linhas) {
      Object.assign(l, {
        "numero da os": l["os"],
        "situacao da os": "Andamento",
        abertura: l["data de abertura"],
        procedimento: l["servicos a fazer"],
        "setor do procedimento": l["tipo da os"],
        observacoes: l["descricao da os"],
      });
    }
    meta.fields!.push("numero da os", "situacao da os", "abertura", "procedimento");
  }
  const faltando =["numero da os", "situacao da os", "abertura", "placa", "motorista", "procedimento"].filter((c) => !meta.fields?.includes(c));
  if (faltando.length) throw new Error(`Coluna não encontrada no CSV: ${faltando.join(", ")}. Use o relatório de OS em andamento e encerradas.`);

  const abertas = new Map<string, OsErp>();
  const concluidas = new Set<string>();
  for (const l of linhas) {
    const os = (l["numero da os"] ?? "").trim();
    if (!/^\d+\|\d+$/.test(os)) continue;
    const id = `erp${os.replace("|", "x")}`;
    const situacao = norm(l["situacao da os"] ?? "");
    if (situacao === "concluida") {
      concluidas.add(id);
      continue;
    }
    if (situacao !== "andamento") continue;

    let o = abertas.get(id);
    if (!o) {
      const aberta_em = data(l["abertura"]);
      if (!aberta_em) throw new Error(`Data de abertura inválida na OS ${os}.`);
      const carretas = [l["placa 2"], l["placa 3"], l["placa 4"]].map(placa).filter(Boolean);
      const classe = norm(l["classificacao"] ?? "");
      const km = Number((l["km"] ?? "").trim());
      // Texto livre pode ter CPF digitado à mão.
      const observacoes = [l["servicos solicitados"], l["observacoes"]].map((t) => (t ?? "").trim()).filter(Boolean).join("\n").replace(/\d{3}\.?\d{3}\.?\d{3}-?\d{2}/g, "[CPF]").slice(0, 2000);
      o = {
        id,
        numero: Number(os.split("|")[1]),
        os_erp: os,
        placa: placa(l["placa"]),
        motorista: (l["motorista"] ?? "").trim().replace(/\s+/g, " "),
        status: "aberta",
        aberta_em,
        entrada: aberta_em,
        previsao: data(l["previsao de entrega"]),
        km: (l["km"] ?? "").trim() && Number.isFinite(km) ? km : null,
        concluida_em: null,
        servico_realizado: null,
        problema: "",
        itens: [],
      };
      if (carretas.length) o.carretas = carretas;
      if (classe === "frota") o.classificacao = { codigo: "901", nome: "FROTA" };
      else if (classe.startsWith("agregad")) o.classificacao = { codigo: null, nome: "AGREGADOS" };
      if ((l["box"] ?? "").trim()) o.box = l["box"].trim();
      if (observacoes) o.observacoes = observacoes;
      abertas.set(id, o);
    }
    const descricao = (l["procedimento"] ?? "").trim();
    const sit = (l["situacao do procedimento"] ?? "").trim().toUpperCase();
    if (!descricao || sit === "CANCELADO") continue;
    o.itens!.push({
      ordem: o.itens!.length + 1,
      codigo: (l["codigo do procedimento"] ?? "").trim() || null,
      descricao,
      setor: (l["setor do procedimento"] ?? "").trim(),
      horas: null,
      feito: sit === "ENCERRADO" || sit === "VERIFICADO",
      feito_em: null,
    });
  }
  for (const o of abertas.values()) {
    o.problema = o.itens!.map((i) => i.descricao).join("; ").slice(0, 2000) || "(sem procedimento no ERP)";
    if (!o.itens!.length) delete o.itens;
  }
  return { abertas: [...abertas.values()], concluidas, simples };
}
