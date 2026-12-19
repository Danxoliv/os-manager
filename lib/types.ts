import type { Timestamp } from "firebase/firestore";

export type Item = { ordem: number; codigo?: string | null; descricao: string; setor: string; horas: number | null; feito: boolean; feito_em: null; obs?: string };

export type OrdemServico = {
  id: string;
  numero: number;
  placa: string;
  motorista: string;
  problema: string;
  status: "aberta" | "concluida";
  aberta_em: Timestamp;
  concluida_em: Timestamp | null;
  servico_realizado: string | null;
  // Opcionais: OS antigas e importadas do ERP não têm.
  manutencao?: string;
  entrada?: Timestamp;
  previsao?: Timestamp | null;
  km?: number | null;
  carretas?: string[];
  classificacao?: { codigo: string | null; nome: string };
  box?: string;
  observacoes?: string;
  itens?: Item[];
  itens_feitos_em?: Record<string, Timestamp>;
};

export type Cadastro = { placa: string; motorista: string };

export type OrdemHistorica = DetalhesHistoricos & {
  os: string;
  numero: string;
  aberta: string; // AAAA-MM-DD
  status: string;
  placa: string;
  carretas: string[];
  motorista: string;
};

// Campos que só o relatório detalhado traz.
export type DetalhesHistoricos = Partial<Record<"liberada" | "tipo" | "setor" | "descricao" | "execucao" | "observacoes" | "veiculo", string>>;
