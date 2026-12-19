// "admin" faz tudo que os outros dois fazem. A mesma regra está em firestore.rules.
export type Papel = "gestor" | "oficina";
export type PapelConta = Papel | "admin";

export const ehPapel = (v: unknown): v is PapelConta => v === "gestor" || v === "oficina" || v === "admin";
export const podeAcessar = (conta: unknown, area: Papel) => conta === area || conta === "admin";
export const inicio = (conta: PapelConta) => (conta === "oficina" ? "/oficina" : "/gestor");
