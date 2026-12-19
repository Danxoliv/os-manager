"use client";

import { collection, doc, getDoc, getDocs, query, runTransaction, serverTimestamp, Timestamp, where } from "firebase/firestore";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { db } from "@/lib/firebase";
import { acharNome } from "@/lib/motorista";
import { CLASSIFICACOES, rotuloClassificacao } from "@/lib/erp";
import type { Cadastro } from "@/lib/types";

const limpaPlaca = (v: string) => v.toUpperCase().replace(/[^A-Z0-9]/g, "");
// datetime-local no horário de Brasília (UTC-3, sem horário de verão).
const paraInput = (d: Date) => new Date(d.getTime() - 3 * 3600_000).toISOString().slice(0, 16);
const deInput = (v: string) => Timestamp.fromDate(new Date(`${v}:00-03:00`));
type Linha = { descricao: string; setor: string; horas: string };
const linhaVazia = (): Linha => ({ descricao: "", setor: "", horas: "" });

// Última OS da placa (primeiro as do app, depois o histórico): padrão de motorista e carretas.
async function ultimaOS(placa: string) {
  for (const [colecao, data] of [["ordens_servico", "aberta_em"], ["historico", "aberta"]]) {
    const { docs } = await getDocs(query(collection(db, colecao), where("placa", "==", placa)));
    // Texto AAAA-MM-DD e Timestamp ordenam corretamente como string dentro de cada coleção.
    const recente = docs.map((d) => d.data()).sort((a, b) => String(b[data]).localeCompare(String(a[data])))[0];
    if (recente) return recente as { motorista: string; carretas?: string[] };
  }
}

const unicos = (v: string[]) => [...new Set(v)].sort((a, b) => a.localeCompare(b, "pt-BR"));

export default function NovaOS() {
  const router = useRouter();
  const [pares, setPares] = useState<Cadastro[] | null>(null);
  const [placa, setPlaca] = useState("");
  const [motorista, setMotorista] = useState("");
  const [entrada, setEntrada] = useState(() => paraInput(new Date()));
  const [previsao, setPrevisao] = useState("");
  const [km, setKm] = useState("");
  const [carretas, setCarretas] = useState(["", "", ""]);
  const [classif, setClassif] = useState(0);
  const [box, setBox] = useState("");
  const [observacoes, setObservacoes] = useState("");
  const [linhas, setLinhas] = useState<Linha[]>([linhaVazia()]);
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    getDoc(doc(db, "resumos", "cadastros"))
      .then((d) => setPares(d.data()?.pares ?? []))
      .catch(() => setErro("Não foi possível carregar o cadastro. Recarregue a página."));
  }, []);

  const placas = unicos((pares ?? []).map((p) => p.placa));
  const motoristas = unicos((pares ?? []).map((p) => p.motorista));

  useEffect(() => {
    const ligados = (pares ?? []).filter((p) => p.placa === placa).map((p) => p.motorista);
    if (!ligados.length) return;
    let atual = true; // descarta a resposta se a placa mudar antes
    ultimaOS(placa)
      .catch(() => undefined)
      .then((ultima) => {
        const padrao = ultima?.motorista ?? (ligados.length === 1 ? ligados[0] : undefined);
        if (!atual) return;
        setMotorista(padrao ?? "");
        // Só sugere carretas se os campos ainda estão vazios.
        const sugeridas = ultima?.carretas;
        if (sugeridas?.length) setCarretas((c) => (c.some(Boolean) ? c : [0, 1, 2].map((i) => sugeridas[i] ?? "")));
      });
    return () => {
      atual = false;
    };
  }, [placa, pares]);

  async function abrir(e: FormEvent) {
    e.preventDefault();
    if (!placas.includes(placa)) return setErro("Escolha uma placa da lista.");
    const nome = acharNome(motoristas, motorista);
    if (!nome) return setErro("Motorista não está no cadastro. Escolha uma sugestão da lista.");
    const itens = linhas
      .filter((l) => l.descricao.trim())
      .map((l, i) => ({ ordem: i + 1, descricao: l.descricao.trim(), setor: l.setor.trim(), horas: l.horas ? Number(l.horas) : null, feito: false, feito_em: null }));
    if (!itens.length) return setErro("Informe ao menos um procedimento.");
    if (itens.some((i) => i.horas !== null && !(i.horas >= 0))) return setErro("Horas inválidas.");
    if (km && !(Number(km) >= 0)) return setErro("KM inválido.");
    setErro("");
    setEnviando(true);
    try {
      await runTransaction(db, async (t) => {
        const contador = doc(db, "contadores", "os");
        const numero = ((await t.get(contador)).data()?.ultimo ?? 0) + 1;
        t.set(contador, { ultimo: numero });
        t.set(doc(collection(db, "ordens_servico")), {
          numero,
          placa,
          motorista: nome,
          problema: itens.map((i) => i.descricao).join("; ").slice(0, 2000),
          manutencao: "Veículo",
          entrada: deInput(entrada),
          previsao: previsao ? deInput(previsao) : null,
          km: km ? Number(km) : null,
          carretas: carretas.filter(Boolean),
          classificacao: CLASSIFICACOES[classif],
          box: box.trim(),
          observacoes: observacoes.trim(),
          itens,
          status: "aberta",
          aberta_em: serverTimestamp(),
          concluida_em: null,
          servico_realizado: null,
        });
      });
      router.push("/gestor");
    } catch {
      setErro("A OS não foi aberta. Confira a internet e tente de novo.");
      setEnviando(false);
    }
  }

  return (
    <main className="pagina max-w-xl">
      <h1 className="titulo">Nova ordem de serviço</h1>
      {pares?.length === 0 && <p className="cartao">Nenhum cadastro ainda. Importe o CSV no Painel.</p>}
      <form onSubmit={abrir} className="cartao space-y-4">
        <label className="rotulo">
          Placa
          <input list="placas" value={placa} onChange={(e) => setPlaca(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))} required className="campo font-mono" autoComplete="off" />
        </label>
        <datalist id="placas">
          {placas.map((p) => (
            <option key={p} value={p} />
          ))}
        </datalist>
        <label className="rotulo">
          Motorista
          <input list="motoristas" value={motorista} onChange={(e) => setMotorista(e.target.value)} required className="campo" autoComplete="off" />
        </label>
        <datalist id="motoristas">
          {motoristas.map((m) => (
            <option key={m} value={m} />
          ))}
        </datalist>
        {carretas.map((c, i) => (
          <label key={i} className="rotulo">
            Placa {i + 2} (carreta)
            <input value={c} onChange={(e) => setCarretas(carretas.map((x, j) => (j === i ? limpaPlaca(e.target.value) : x)))} maxLength={8} className="campo font-mono" autoComplete="off" />
          </label>
        ))}
        <label className="rotulo">
          Manutenção
          <select className="campo" disabled>
            <option>Veículo</option>
          </select>
        </label>
        <label className="rotulo">
          Data/Hora entrada
          <input type="datetime-local" value={entrada} onChange={(e) => setEntrada(e.target.value)} required className="campo" />
        </label>
        <label className="rotulo">
          Previsão de entrega
          <input type="datetime-local" value={previsao} onChange={(e) => setPrevisao(e.target.value)} className="campo" />
        </label>
        <label className="rotulo">
          KM
          <input type="number" min={0} value={km} onChange={(e) => setKm(e.target.value)} className="campo" />
        </label>
        <p className="rotulo">Setor: 900 MANUTENÇÃO</p>
        <label className="rotulo">
          Classificação
          <select value={classif} onChange={(e) => setClassif(Number(e.target.value))} className="campo">
            {CLASSIFICACOES.map((c, i) => (
              <option key={c.nome} value={i}>
                {rotuloClassificacao(c)}
              </option>
            ))}
          </select>
        </label>
        <label className="rotulo">
          Box
          <input value={box} onChange={(e) => setBox(e.target.value)} maxLength={50} className="campo" />
        </label>
        <fieldset className="space-y-3">
          <legend className="rotulo">Procedimentos</legend>
          {linhas.map((l, i) => (
            <div key={i} className="space-y-2 rounded-2xl bg-elevado p-3">
              <input aria-label={`Descrição do item ${i + 1}`} placeholder={`Item ${i + 1}: descrição`} value={l.descricao} maxLength={200} required={i === 0} className="campo"
                onChange={(e) => setLinhas(linhas.map((x, j) => (j === i ? { ...x, descricao: e.target.value } : x)))} />
              <div className="flex gap-2">
                <input aria-label={`Setor do item ${i + 1}`} placeholder="Setor (ex.: MECÂNICA)" value={l.setor} maxLength={50} className="campo"
                  onChange={(e) => setLinhas(linhas.map((x, j) => (j === i ? { ...x, setor: e.target.value } : x)))} />
                <input aria-label={`Horas do item ${i + 1}`} placeholder="Horas" type="number" min={0} step="any" value={l.horas} className="campo w-24"
                  onChange={(e) => setLinhas(linhas.map((x, j) => (j === i ? { ...x, horas: e.target.value } : x)))} />
              </div>
              {linhas.length > 1 && (
                <button type="button" className="botao" onClick={() => setLinhas(linhas.filter((_, j) => j !== i))}>
                  Remover item {i + 1}
                </button>
              )}
            </div>
          ))}
          {linhas.length < 50 && (
            <button type="button" className="botao" onClick={() => setLinhas([...linhas, linhaVazia()])}>
              + Adicionar item
            </button>
          )}
        </fieldset>
        <label className="rotulo">
          Observações
          <textarea value={observacoes} onChange={(e) => setObservacoes(e.target.value)} maxLength={1000} rows={3} className="campo" />
        </label>
        <p role="alert" className="font-semibold text-red-400">{erro}</p>
        <button className="botao botao-primario w-full" disabled={enviando || !pares}>
          {enviando ? "Abrindo…" : "Abrir OS"}
        </button>
      </form>
    </main>
  );
}
