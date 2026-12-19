"use client";

import { useEffect, useRef, useState } from "react";
import { ligarPush, pushDisponivel } from "@/lib/fcm";

export default function Notificacoes() {
  const [estado, setEstado] = useState<"oculto" | "pedir" | "ligado" | "bloqueado" | "indisponivel">("oculto");
  const [mensagem, setMensagem] = useState("");
  const desligar = useRef<() => void>(undefined);

  async function ligar() {
    try {
      desligar.current?.();
      desligar.current = await ligarPush(setMensagem, () => setMensagem("Não foi possível salvar este aparelho."));
      setEstado("ligado");
    } catch (e) {
      console.error("Push:", e);
      setEstado("pedir");
      setMensagem("Não foi possível ativar as notificações.");
    }
  }

  useEffect(() => {
    let montado = true;
    pushDisponivel().then((ok) => {
      if (!montado) return;
      if (!ok) return setEstado("indisponivel");
      // Permissão já dada: registra de novo a cada abertura.
      if (Notification.permission === "granted") ligar();
      else setEstado(Notification.permission === "denied" ? "bloqueado" : "pedir");
    });
    return () => {
      montado = false;
      desligar.current?.();
    };
  }, []);

  // O navegador só aceita o pedido de permissão a partir de um toque.
  async function pedir() {
    setMensagem("");
    const resposta = await Notification.requestPermission();
    if (resposta === "granted") await ligar();
    else if (resposta === "denied") setEstado("bloqueado");
  }

  return (
    <div>
      {estado === "pedir" && (
        <button className="botao" onClick={pedir}>
          Ativar notificações
        </button>
      )}
      {estado === "ligado" && <p className="text-sm opacity-75">Notificações ativadas neste aparelho.</p>}
      {estado === "bloqueado" && <p className="text-sm">Notificações bloqueadas. Libere nas configurações do navegador.</p>}
      {estado === "indisponivel" && <p className="text-sm">Este navegador não recebe notificações. No iPhone, adicione o app à Tela de Início.</p>}
      <p role="status" className="font-semibold">{mensagem}</p>
    </div>
  );
}
