import { onSnapshot, type DocumentSnapshot, type Query } from "firebase/firestore";
import { useEffect, useState } from "react";
import type { OrdemServico } from "./types";

// "estimate": evita data vazia enquanto o servidor ainda não confirmou o horário.
export const paraOrdem = (d: DocumentSnapshot) =>
  ({ ...d.data({ serverTimestamps: "estimate" }), id: d.id }) as OrdemServico;

// A consulta precisa ser estável (declarada fora do componente).
export function useOrdens(consulta: Query) {
  const [ordens, setOrdens] = useState<OrdemServico[] | null>(null);
  const [erro, setErro] = useState("");
  useEffect(
    () =>
      onSnapshot(
        consulta,
        (s) => setOrdens(s.docs.map(paraOrdem)),
        () => setErro("A lista parou de atualizar. Confira a internet e recarregue a página."),
      ),
    [consulta],
  );
  return { ordens, erro };
}
