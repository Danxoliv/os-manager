"use client";

import { collection, getDocs, limit, orderBy, query, where } from "firebase/firestore";
import { useEffect, useState, type FormEvent } from "react";
import { db } from "@/lib/firebase";
import type { OrdemHistorica } from "@/lib/types";

const historico = collection(db, "historico");
const recentes = query(historico, orderBy("aberta", "desc"), limit(100));
// "AAAA-MM-DD HH:MM:SS" (ou só a data) -> "DD/MM/AAAA HH:MM"
const dataBr = (iso: string) => `${iso.slice(0, 10).split("-").reverse().join("/")} ${iso.slice(11, 16)}`.trim();

export default function Historico() {
  const [busca, setBusca] = useState("");
  const [consulta, setConsulta] = useState(recentes);
  const [ordens, setOrdens] = useState<OrdemHistorica[] | null>(null);
  const [erro, setErro] = useState("");

  useEffect(() => {
    let atual = true; // descarta resposta de uma busca anterior
    getDocs(consulta)
      .then((s) => {
        if (!atual) return;
        const lista = s.docs.map((d) => d.data() as OrdemHistorica);
        setOrdens(lista.sort((a, b) => b.aberta.localeCompare(a.aberta)));
        setErro("");
      })
      .catch(() => atual && setErro("Não foi possível carregar o histórico."));
    return () => {
      atual = false;
    };
  }, [consulta]);

  function buscar(e: FormEvent) {
    e.preventDefault();
    const v = busca.toUpperCase().replace(/[^A-Z0-9]/g, "");
    setOrdens(null);
    // Só dígitos: número da OS. Senão: placa. Sem índice composto, ordena no cliente.
    if (!v) setConsulta(query(historico, orderBy("aberta", "desc"), limit(100)));
    else setConsulta(query(historico, where(/^\d+$/.test(v) ? "numero" : "placa", "==", v)));
  }

  return (
    <main className="pagina">
      <h1 className="titulo">Histórico do ERP</h1>
      <form onSubmit={buscar} className="cartao flex flex-wrap items-end gap-3">
        <label className="rotulo min-w-48 flex-1">
          Placa ou número da OS
          <input value={busca} onChange={(e) => setBusca(e.target.value)} className="campo" />
        </label>
        <button className="botao botao-primario px-6">Buscar</button>
      </form>
      <p role="alert" className="font-semibold text-red-400">{erro}</p>
      {!ordens && !erro && <p className="text-suave">Carregando…</p>}
      {ordens && <p role="status" className="text-sm text-suave">{ordens.length === 0 ? "Nada encontrado." : `${ordens.length} ordens`}</p>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {ordens?.map((o) => (
          <article key={o.os} className="cartao space-y-1">
            <h2 className="font-mono text-xl font-semibold">{o.placa}</h2>
            <p className="text-sm text-suave">OS {o.os}</p>
            <p className="font-medium">{o.motorista}</p>
            {o.carretas.length > 0 && <p className="text-sm">Carretas/dolly: {o.carretas.join(", ")}</p>}
            <p className="text-sm text-suave">
              Aberta em {dataBr(o.aberta)}
              {o.liberada && ` · Liberada em ${dataBr(o.liberada)}`} · {o.status}
            </p>
            {(o.tipo || o.setor) && <p className="text-sm text-suave">{[o.tipo, o.setor].filter(Boolean).join(" · ")}</p>}
            {o.descricao && <p className="whitespace-pre-wrap break-words text-sm">Problema: {o.descricao}</p>}
            {o.execucao && <p className="whitespace-pre-wrap break-words text-sm">Serviço: {o.execucao}</p>}
            {o.observacoes && <p className="whitespace-pre-wrap break-words text-sm">Obs.: {o.observacoes}</p>}
          </article>
        ))}
      </div>
    </main>
  );
}
