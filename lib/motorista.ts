const chave = (v: string) => v.normalize("NFD").replace(/\p{M}/gu, "").trim().replace(/\s+/g, " ").toUpperCase();

// Devolve o nome como está no cadastro, ignorando maiúsculas, acentos e espaços.
export const acharNome = (lista: string[], digitado: string) => lista.find((n) => chave(n) === chave(digitado));
