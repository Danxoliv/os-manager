"use client";

import { collection, query, where } from "firebase/firestore";
import { useState } from "react";
import Icone from "@/components/Icone";
import LinhaOS, { limpar } from "@/components/LinhaOS";
import { db } from "@/lib/firebase";
import { useOrdens } from "@/lib/ordens";

const consulta = query(collection(db, "ordens_servico"), where("status", "==", "aberta"));

export default function Oficina() {
  const { ordens, erro } = useOrdens(consulta);
  const [busca, setBusca] = useState("");
  const [agora] = useState(Date.now);
  // Ordenado aqui para não exigir índice composto: a mais antiga primeiro.
  const abertas = [...(ordens ?? [])].sort((a, b) => a.aberta_em.toMillis() - b.aberta_em.toMillis());
  // A placa de uma carreta aparece no texto do problema; "abc-1d23" também encontra.
  const termo = limpar(busca);
  const visiveis = abertas.filter((o) => [o.placa, String(o.numero), o.motorista, o.problema].some((v) => limpar(v).includes(termo)));

  return (
    <main className="pagina max-w-3xl">
      <div className="flex items-center justify-between gap-3">
        <h1 className="titulo">OS abertas</h1>
        <span className="rounded-full bg-lima px-4 py-1 text-lg font-semibold tabular-nums text-tinta">{abertas.length}</span>
      </div>
      <label className="relative block">
        <span className="sr-only">Buscar por placa, número da OS ou motorista</span>
        <Icone nome="busca" className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-suave" />
        <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Placa, número da OS ou motorista" className="campo mt-0 rounded-full pl-11" autoComplete="off" />
      </label>
      {termo && <p role="status" className="text-sm text-suave">{visiveis.length === 0 ? "Nada encontrado." : `${visiveis.length} encontradas`}</p>}
      <p role="alert" className="font-semibold text-red-400 empty:hidden">{erro}</p>
      {!ordens && !erro && <p className="text-suave">Carregando…</p>}
      {ordens?.length === 0 && <p className="rounded-3xl border border-dashed border-borda p-8 text-center text-suave">Nenhuma OS aberta.</p>}
      {visiveis.length > 0 && (
        <ul className="cartao space-y-1 p-2 sm:p-2">
          {visiveis.map((os) => (
            <li key={os.id}>
              <LinhaOS os={os} agora={agora} href={`/oficina/${os.id}`} />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
