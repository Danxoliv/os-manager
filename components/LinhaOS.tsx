import Link from "next/link";
import type { OrdemServico } from "@/lib/types";

// "abc-1d23" encontra "ABC1D23": ignora caixa e pontuação.
export const limpar = (v: string) => v.toUpperCase().replace(/[^A-Z0-9]/g, "");
export const atrasada = (os: OrdemServico, agora: number) => os.status === "aberta" && !!os.previsao && os.previsao.toMillis() < agora;

function idade(ms: number) {
  const min = Math.max(0, Math.floor(ms / 60000));
  if (min < 60) return `há ${min} min`;
  if (min < 60 * 24) return `há ${Math.floor(min / 60)} h`;
  return `há ${Math.floor(min / 1440)} d`;
}

// Linha compacta da lista: botão (seleciona no painel) ou link (abre a OS na oficina).
export default function LinhaOS({ os, agora, selecionada, onClick, href }: { os: OrdemServico; agora: number; selecionada?: boolean; onClick?: () => void; href?: string }) {
  const atraso = atrasada(os, agora);
  const classe = `flex min-h-14 w-full items-center gap-3 rounded-2xl px-4 py-3 text-left transition-colors ${selecionada ? "bg-texto text-tinta" : "hover:bg-elevado"}`;
  const conteudo = (
    <>
      <span aria-hidden="true" className={`size-2.5 shrink-0 rounded-full ${os.status === "aberta" ? "bg-amber-400" : "bg-emerald-400"}`} />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-2">
          <span className="font-mono font-semibold">{os.placa}</span>
          <span className={`text-xs ${selecionada ? "text-tinta/70" : "text-suave"}`}>OS {os.numero}</span>
        </span>
        <span className={`block truncate text-sm ${selecionada ? "text-tinta/80" : "text-suave"}`}>{os.motorista}</span>
        {os.status === "aberta" && !!os.itens?.length && (
          <span className={`block text-xs font-semibold ${selecionada ? "text-tinta/80" : "text-lima"}`}>{os.itens.filter((i) => i.feito).length} de {os.itens.length} feitos</span>
        )}
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1 text-xs">
        <span className={selecionada ? "text-tinta/70" : "text-suave"}>{idade(agora - os.aberta_em.toMillis())}</span>
        {atraso && <span className={`rounded-full px-2 py-0.5 font-semibold ${selecionada ? "bg-red-700 text-white" : "bg-red-500/20 text-red-300"}`}>Atrasada</span>}
        <span className="sr-only">{os.status === "aberta" ? "Aberta" : "Concluída"}</span>
      </span>
    </>
  );
  return href ? (
    <Link href={href} className={classe}>
      {conteudo}
    </Link>
  ) : (
    <button type="button" onClick={onClick} aria-pressed={selecionada} className={classe}>
      {conteudo}
    </button>
  );
}
