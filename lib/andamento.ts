import type { OrdemHistorica } from "./types";

// OS "em andamento" no ERP vira OS aberta no app, com o mesmo número (é o que se fecha lá).
export function paraOsAberta(h: OrdemHistorica) {
  const placa = h.placa || h.veiculo || "";
  const texto = h.descricao || h.observacoes || `${[h.tipo, h.setor].filter(Boolean).join(" · ")} (sem descrição no ERP)`;
  return {
    // Só letras e números: a rota de notificação exige esse formato.
    id: `erp${h.os.replace("|", "x").replace(/[^A-Za-z0-9]/g, "")}`,
    numero: Number(h.numero),
    os_erp: h.os,
    placa,
    motorista: h.motorista,
    problema: h.veiculo && h.veiculo !== placa ? `Veículo ${h.veiculo}: ${texto}` : texto,
    // O relatório traz o horário de Brasília.
    aberta_em: new Date(`${h.aberta.replace(" ", "T")}-03:00`),
  };
}
