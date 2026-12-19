import type { OrdemServico } from "@/lib/types";

export default function StatusBadge({ status }: { status: OrdemServico["status"] }) {
  const aberta = status === "aberta";
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${aberta ? "bg-amber-400/15 text-amber-300" : "bg-emerald-400/15 text-emerald-300"}`}>
      <span aria-hidden="true" className={`size-2 rounded-full ${aberta ? "bg-amber-400" : "bg-emerald-400"}`} />
      {aberta ? "Aberta" : "Concluída"}
    </span>
  );
}
