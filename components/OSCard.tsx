import type { ReactNode } from "react";
import { camposErp, formatarData, textoErp } from "@/lib/erp";
import type { OrdemServico } from "@/lib/types";
import CopyButton from "./CopyButton";
import Icone from "./Icone";
import StatusBadge from "./StatusBadge";

// "copiavel": tela do gestor, com um botão de copiar por campo.
export default function OSCard({ os, copiavel, children }: { os: OrdemServico; copiavel?: boolean; children?: ReactNode }) {
  const concluida = os.status === "concluida";
  const itens = os.itens ?? [];
  return (
    <article className="cartao space-y-5">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-mono text-2xl font-semibold tracking-tight">{os.placa}</h3>
          <p className="text-sm text-suave">OS {os.numero} · {os.motorista}</p>
        </div>
        <StatusBadge status={os.status} />
      </header>
      {copiavel ? (
        <>
          <dl className="grid gap-2 sm:grid-cols-2">
            {camposErp(os)
              .filter(([nome]) => concluida || (nome !== "Serviço realizado" && nome !== "Conclusão"))
              .map(([nome, valor]) => {
                const item = nome.startsWith("Item ") ? itens.find((i) => `Item ${i.ordem}` === nome) : undefined;
                const longo =valor.length > 40 || nome === "Observações" || nome === "Problema" || nome === "Serviço realizado" || nome.startsWith("Item ") || nome.startsWith("Obs. item ");
                return (
                  <div key={nome} className={`flex items-center justify-between gap-3 rounded-2xl bg-elevado p-3 ${longo ? "sm:col-span-2" : ""}`}>
                    <div className="min-w-0">
                      <dt className="text-xs font-medium uppercase tracking-wide text-suave">
                        {nome}
                        {item && <span className={`ml-2 rounded-full px-2 py-0.5 normal-case ${item.feito ? "bg-lima/15 font-semibold text-lima" : "bg-amber-400/15 text-amber-300"}`}>{item.feito ? "Feito" : "Pendente"}</span>}
                      </dt>
                      <dd className="whitespace-pre-wrap break-words font-medium">{valor}</dd>
                    </div>
                    <CopyButton texto={valor} rotulo="Copiar" descricao={`Copiar ${nome}`} className="bg-superficie" />
                  </div>
                );
              })}
          </dl>
          {concluida && <CopyButton texto={textoErp(os)} rotulo="Copiar tudo para o ERP" className="botao-primario w-full" />}
        </>
      ) : (
        <>
          <div className="rounded-2xl bg-elevado p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-suave">{itens.length ? "Procedimentos" : "Problema"}</p>
            {itens.length ? (
              <ul className="mt-2 space-y-1">
                {itens.map((i) => (
                  <li key={i.ordem} className={`flex items-start gap-2 ${i.feito ? "text-suave line-through" : ""}`}>
                    <span className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full ${i.feito ? "bg-lima text-tinta" : "border border-borda"}`}>
                      {i.feito && <Icone nome="certo" className="size-3.5" />}
                    </span>
                    <span>
                      {i.ordem}. {i.descricao}
                      {i.setor && ` (${i.setor})`}
                      {i.feito && <span className="sr-only"> (feito)</span>}
                      {i.obs && <span className="block whitespace-pre-wrap text-sm text-suave no-underline">Oficina: {i.obs}</span>}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 whitespace-pre-wrap">{os.problema}</p>
            )}
          </div>
          {(os.km != null || !!os.carretas?.length) && (
            <p className="text-sm text-suave">
              {os.km != null && `KM ${os.km}`}
              {os.km != null && !!os.carretas?.length && " · "}
              {!!os.carretas?.length && `Carretas ${os.carretas.join(", ")}`}
            </p>
          )}
          {os.servico_realizado && (
            <p className="whitespace-pre-wrap rounded-2xl bg-emerald-400/10 p-4">
              <span className="block text-xs font-medium uppercase tracking-wide text-emerald-300">Serviço realizado</span>
              {os.servico_realizado}
            </p>
          )}
          <p className="text-sm text-suave">
            Aberta em {formatarData(os.aberta_em)}
            {os.concluida_em && ` · Concluída em ${formatarData(os.concluida_em)}`}
          </p>
        </>
      )}
      {children}
    </article>
  );
}
