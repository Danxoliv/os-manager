"use client";

import { useState, type ChangeEvent } from "react";
import { auth } from "@/lib/firebase";
import Icone from "./Icone";

export default function ImportCsv() {
  const [mensagem, setMensagem] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function importar(e: ChangeEvent<HTMLInputElement>, abertas = false) {
    const input = e.target;
    const arquivo = input.files?.[0];
    if (!arquivo) return;
    setEnviando(true);
    setMensagem("Importando…");
    try {
      if (arquivo.size > 4 * 1024 * 1024) throw new Error("Arquivo acima de 4 MB.");
      const corpo = new FormData();
      corpo.set("arquivo", arquivo);
      if (abertas) corpo.set("abertas", "1");
      const resposta = await fetch("/api/import-csv", {
        method: "POST",
        headers: { authorization: `Bearer ${await auth.currentUser?.getIdToken()}` },
        body: corpo,
      });
      const dados = await resposta.json();
      if (!resposta.ok) throw new Error(dados.erro);
      setMensagem(
        dados.novas === undefined
          ? `${dados.importados} cadastros lidos, ${dados.novos} novos. ${dados.ignoradas} linhas ignoradas.`
          : `OS: ${dados.novas} novas, ${dados.fechadas} encerradas no ERP, ${dados.atualizadas} atualizadas, ${dados.sem_info} sem informação no arquivo.`,
      );
    } catch (erro) {
      setMensagem((erro as Error).message);
    } finally {
      setEnviando(false);
      input.value = ""; // permite escolher o mesmo arquivo de novo
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="botao focus-within:outline-2 focus-within:outline-lima has-disabled:opacity-50">
        <Icone nome="enviar" />
        Importar cadastro CSV
        <input type="file" accept=".csv,text/csv" className="sr-only" disabled={enviando} onChange={importar} />
      </label>
      <label className="botao focus-within:outline-2 focus-within:outline-lima has-disabled:opacity-50">
        <Icone nome="enviar" />
        Atualizar abertas do ERP
        <input type="file" accept=".csv,text/csv" className="sr-only" disabled={enviando} onChange={(e) => importar(e, true)} />
      </label>
      <p role="status" className="w-full text-sm text-suave">{mensagem}</p>
    </div>
  );
}
