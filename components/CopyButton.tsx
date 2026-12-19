"use client";

import { useState } from "react";
import Icone from "./Icone";

export default function CopyButton({ texto, rotulo, descricao, className = "" }: { texto: string; rotulo: string; descricao?: string; className?: string }) {
  const [aviso, setAviso] = useState("");

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
      setAviso("Copiado!");
    } catch {
      setAviso("Não copiou");
    }
    setTimeout(() => setAviso(""), 2000);
  }

  return (
    <button type="button" className={`botao shrink-0 ${className}`} onClick={copiar} aria-label={descricao}>
      <Icone nome={aviso === "Copiado!" ? "certo" : "copiar"} />
      <span aria-live="polite">{aviso || rotulo}</span>
    </button>
  );
}
