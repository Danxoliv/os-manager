"use client";

import { doc, onSnapshot, serverTimestamp, updateDoc } from "firebase/firestore";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useEffect, useState, type FormEvent } from "react";
import Icone from "@/components/Icone";
import OSCard from "@/components/OSCard";
import { auth, db } from "@/lib/firebase";
import { paraOrdem } from "@/lib/ordens";
import type { OrdemServico } from "@/lib/types";

export default function Concluir({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [os, setOs] = useState<OrdemServico | null | undefined>(undefined);
  const [servico, setServico] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [salvo, setSalvo] = useState<number | null>(null);
  const itens = os?.itens ?? [];
  const pendentes = itens.some((i) => !i.feito);

  async function marcar(ordem: number) {
    if (!os?.itens) return;
    setErro("");
    try {
      await updateDoc(doc(db, "ordens_servico", id), {
        itens: os.itens.map((i) => (i.ordem === ordem ? { ...i, feito: true } : i)),
        [`itens_feitos_em.${ordem}`]: serverTimestamp(),
      });
    } catch {
      setErro("Não foi possível marcar o item. Confira a internet e tente de novo.");
    }
  }

  async function salvarObs(ordem: number, obs: string) {
    if (!os?.itens || (os.itens.find((i) => i.ordem === ordem)?.obs ?? "") === obs) return;
    setErro("");
    setSalvo(ordem);
    try {
      await updateDoc(doc(db, "ordens_servico", id), { itens: os.itens.map((i) => (i.ordem === ordem ? { ...i, obs } : i)) });
    } catch {
      setSalvo(null);
      setErro("Não foi possível salvar a observação. Confira a internet e tente de novo.");
    }
  }

  useEffect(
    () =>
      onSnapshot(
        doc(db, "ordens_servico", id),
        (d) => setOs(d.exists() ? paraOrdem(d) : null),
        () => setErro("Não foi possível carregar a OS."),
      ),
    [id],
  );

  async function concluir(e: FormEvent) {
    e.preventDefault();
    if (!servico.trim()) return setErro("Descreva o serviço feito.");
    setErro("");
    setEnviando(true);
    try {
      await updateDoc(doc(db, "ordens_servico", id), {
        status: "concluida",
        servico_realizado: servico.trim(),
        concluida_em: serverTimestamp(),
      });
    } catch {
      setErro("A OS não foi concluída. Confira a internet e tente de novo.");
      setEnviando(false);
      return;
    }
    // A conclusão já está gravada: falha no aviso não a desfaz.
    // shortcut: sem nova tentativa; se falhar com frequência, disparar por gatilho do Firestore (plano pago).
    try {
      const resposta = await fetch("/api/notificar", {
        method: "POST",
        headers: { authorization: `Bearer ${await auth.currentUser?.getIdToken()}`, "content-type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!resposta.ok) throw new Error();
      router.push("/oficina");
    } catch {
      setErro("OS concluída, mas o aviso ao gestor não saiu. Avise por outro meio.");
      setEnviando(false);
    }
  }

  return (
    <main className="pagina max-w-xl">
      <Link href="/oficina" className="botao">
        ← Voltar
      </Link>
      {os === undefined && !erro && <p>Carregando…</p>}
      {os === null && <p className="cartao">OS não encontrada.</p>}
      {os && <OSCard os={os} />}
      {os?.status === "aberta" && (os.km != null || os.carretas?.length || os.observacoes || itens.length > 0) && (
        <section className="cartao space-y-3">
          {os.km != null && <p><b>KM:</b> {os.km}</p>}
          {!!os.carretas?.length && <p><b>Carretas:</b> {os.carretas.join(", ")}</p>}
          {os.observacoes && <p className="whitespace-pre-wrap"><b>Observações:</b> {os.observacoes}</p>}
          {itens.length > 0 && (
            <ul className="space-y-2">
              {itens.map((i) => (
                <li key={i.ordem} className="space-y-2 rounded-2xl bg-elevado p-4 text-lg">
                  <div className="flex min-h-16 items-center justify-between gap-3">
                  <span className={i.feito ? "text-suave line-through" : ""}>
                    {i.ordem}. {i.descricao}
                    {i.setor && ` (${i.setor})`}
                  </span>
                  {i.feito ? <span className="inline-flex items-center gap-1 rounded-full bg-lima/15 px-3 py-1 text-sm font-semibold text-lima"><Icone nome="certo" />Feito</span> : <button type="button" className="botao botao-primario shrink-0" onClick={() => marcar(i.ordem)}>Marcar feito</button>}
                  </div>
                  <textarea
                    key={`${i.ordem}-${i.obs ?? ""}`}
                    aria-label={`Observações da oficina do item ${i.ordem}`}
                    defaultValue={i.obs ?? ""}
                    placeholder="Observações da oficina…"
                    maxLength={500}
                    rows={2}
                    className="campo text-base"
                    onChange={() => setSalvo(null)}
                    onBlur={(e) => salvarObs(i.ordem, e.target.value.trim())}
                  />
                  {salvo === i.ordem && <p role="status" className="text-sm text-lima">Salvo</p>}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
      {(os?.status === "aberta" || enviando) && (
        <form onSubmit={concluir} className="cartao space-y-4">
          <label className="rotulo">
            Serviço realizado
            <textarea value={servico} onChange={(e) => setServico(e.target.value)} required maxLength={2000} rows={5} className="campo" />
          </label>
          {pendentes && (
            <p id="falta-feito" className="rounded-2xl bg-amber-400/15 p-3 font-semibold text-amber-300">
              Para concluir, falta marcar como feito: {itens.filter((i) => !i.feito).map((i) => `${i.ordem}. ${i.descricao}`).join("; ")}
            </p>
          )}
          <button className="botao botao-primario w-full" disabled={enviando || pendentes} aria-describedby={pendentes ? "falta-feito" : undefined}>
            <Icone nome="certo" />
            {enviando ? "Enviando…" : "Concluir OS"}
          </button>
        </form>
      )}
      <p role="alert" className="font-semibold text-red-400">{erro}</p>
    </main>
  );
}
