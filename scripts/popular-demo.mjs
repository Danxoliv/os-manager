// Enche um projeto Firebase de DEMONSTRAÇÃO com dados inventados (OS abertas e concluídas, histórico, cadastros, 2 usuários).
// Uso: DEMO_SENHA=... node scripts/popular-demo.mjs [--gravar]
//   Sem --gravar só mostra o resumo (não conecta ao Firestore). Com --gravar usa ids fixos com set(): rodar de novo
//   renova as datas sem duplicar. Nunca apaga nada. Aborta se o project_id da conta de serviço não terminar em "-demo"
//   ou não for igual a NEXT_PUBLIC_FIREBASE_PROJECT_ID. Usuários: gestor@exemplo.com e oficina@exemplo.com (senha = DEMO_SENHA).
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import nextEnv from "@next/env";
import { cert, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { CLASSIFICACOES } from "../lib/erp.ts";
import { gravarCadastros } from "../lib/gravar-cadastros.ts";

const gravar = process.argv.includes("--gravar");
nextEnv.loadEnvConfig(fileURLToPath(new URL("..", import.meta.url)), true, { info() {}, error() {} });

let conta;
try {
  conta = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
} catch {
  throw new Error("FIREBASE_SERVICE_ACCOUNT ausente ou inválida.");
}
const projeto = String(conta.project_id ?? "");
if (!projeto.endsWith("-demo") || projeto !== process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID) {
  throw new Error(`Abortado: o projeto "${projeto}" não é um projeto -demo igual a NEXT_PUBLIC_FIREBASE_PROJECT_ID.`);
}

// ---- Dados-base (tudo inventado) ----
const MOTORISTAS = ["Anselmo Tavorino", "Ricardo Bellanova", "Jocélio Marquedes", "Valdir Pontacci", "Edmilson Corvalho", "Nivaldo Sarantes", "Orestes Vilhaça", "Cleiton Brandolim", "Adilson Quintarelli", "Gerson Montefusco", "Reinaldo Zaccarelli", "Wellington Pavanello"];
const placaCavalo = (i) => `DEM${(i % 9) + 1}${"AB"[Math.floor(i / 9)]}${String(i + 1).padStart(2, "0")}`; // 18 cavalos
const placaCarreta = (i) => `TST${(i % 9) + 1}C${String(i + 1).padStart(2, "0")}`;
const motoristaDe = (p) => MOTORISTAS[p % MOTORISTAS.length];
// [codigo, descricao, setor, execucao]
const CAT = [
  ["1021", "Troca de pastilhas e lonas de freio do eixo dianteiro", "FREIOS", "Pastilhas e lonas trocadas, freio regulado e testado em pista."],
  ["1022", "Regulagem de freios do eixo traseiro", "FREIOS", "Freios traseiros regulados e câmaras revisadas."],
  ["1030", "Troca de pneus dianteiros (2 unidades)", "BORRACHARIA", "Dois pneus novos montados, calibragem conforme especificação."],
  ["1031", "Rodízio e balanceamento de pneus", "BORRACHARIA", "Rodízio feito e rodas balanceadas."],
  ["1040", "Troca de amortecedores dianteiros", "SUSPENSÃO", "Amortecedores dianteiros substituídos e buchas conferidas."],
  ["1041", "Substituição de bolsas de ar da suspensão traseira", "SUSPENSÃO", "Bolsas de ar trocadas, sem vazamento após teste."],
  ["1050", "Reparo no alternador e troca de correia", "ELÉTRICA", "Alternador reparado e correia nova instalada."],
  ["1051", "Troca de bateria e limpeza de terminais", "ELÉTRICA", "Bateria nova instalada, terminais limpos e protegidos."],
  ["1052", "Revisão do chicote elétrico da carreta", "ELÉTRICA", "Chicote revisado, luzes de sinalização funcionando."],
  ["1060", "Correção de vazamento de óleo no cárter", "MECÂNICA", "Junta do cárter trocada, sem vazamento após teste."],
  ["1061", "Correção de vazamento no sistema de ar", "MECÂNICA", "Conexões do sistema de ar refeitas, pressão estável."],
  ["1070", "Troca de óleo do motor e filtros", "LUBRIFICAÇÃO", "Óleo e filtros de óleo, ar e combustível trocados."],
  ["1071", "Troca de óleo do câmbio e diferencial", "LUBRIFICAÇÃO", "Óleo do câmbio e do diferencial substituído."],
  ["1062", "Troca da mangueira do radiador", "MECÂNICA", "Mangueira trocada, sistema de arrefecimento sangrado."],
  ["1080", "Alinhamento e cambagem do eixo dianteiro", "SUSPENSÃO", "Eixo dianteiro alinhado dentro da tolerância."],
  ["1063", "Troca de coxim do motor", "MECÂNICA", "Coxim substituído e fixações reapertadas."],
];
const OBS_OS = ["Motorista relata ruído ao frear em descidas.", "Liberar até o fim do dia, carga programada.", "Veículo chegou com luz de alerta de pressão do ar acesa.", "Conferir também o nível do fluido de arrefecimento."];
const OBS_ITEM = ["Peça de reposição chegou no mesmo dia.", "Aguardou liberação do box.", "Reaperto conferido por segundo mecânico.", "Teste de rodagem de 10 km sem anomalias."];

// Abertas: [cavalo, procedimentos, feitos, idade(h), previsao(h a partir de agora; negativo = atrasada), km, box, classificacao, carretas, obs]
const ABERTAS = [
  [0, [0, 1], 1, 54, -20, 412300, "B01", 0, 2, 0],
  [1, [9, 11], 0, 80, -6, 287410, "B02", 0, 1, 1],
  [2, [5], 0, 100, -30, 531200, "B03", 1, 2, 2],
  [3, [6, 7, 8], 2, 66, -3, 198760, "B04", 0, 1, -1],
  [4, [10, 13], 1, 49, -12, 344080, "B05", 0, 0, 3],
  [5, [2], 0, 6, 30, 120550, "B06", 0, 0, -1],
  [6, [11, 12], 2, 20, 10, 255900, "B07", 1, 1, -1],
  [7, [4, 14], 1, 28, 40, 460330, "B08", 0, 2, 0],
  [8, [0], 1, 9, 6, 301210, "B09", 0, 1, -1],
  [9, [7], 0, 3, 52, 88400, "B10", 1, 0, -1],
  [10, [3, 2, 14], 0, 14, 22, 372050, "B11", 0, 2, 2],
  [11, [9], 0, 2, 70, 215640, "B12", 0, 0, -1],
  [12, [1, 0, 15, 10], 2, 40, 16, 498770, "B13", 0, 2, 1],
  [13, [8, 6], 0, 11, 28, 143990, "B14", 1, 1, -1],
  [14, [12], 1, 5, 44, 276300, "B15", 0, 0, -1],
];
// Concluídas: [cavalo, procedimentos, quando (0 = hoje, 1..6 = dias atrás), duração (h), obs]
const CONCLUIDAS = [
  [15, [11], 0, 5, -1],
  [16, [0, 1], 0, 22, 0],
  [17, [2, 3], 0, 9, -1],
  [3, [7], 1, 6, 1],
  [5, [10], 1, 30, -1],
  [8, [4, 14], 2, 41, 2],
  [10, [12, 11], 3, 12, -1],
  [12, [6], 3, 27, 3],
  [1, [13], 4, 8, -1],
  [14, [9, 15], 6, 52, 0],
];

// ---- Geração (determinística; só o "agora" muda) ----
const H = 3600_000;
const DIA = 24 * H;
const agora = Date.now();
const inicioHoje = Math.floor((agora - 3 * H) / DIA) * DIA + 3 * H; // 00:00 de Brasília (UTC-3, sem horário de verão)
const dt = (ms) => new Date(Math.round(ms));
const brt = (ms) => new Date(ms - 3 * H).toISOString().replace("T", " ").slice(0, 19);
const classe = (i) => ({ codigo: CLASSIFICACOES[i].codigo, nome: CLASSIFICACOES[i].nome });
const item = (p, ordem, feito) => ({ ordem, codigo: CAT[p][0], descricao: CAT[p][1], setor: CAT[p][2], horas: null, feito, feito_em: null });

function montar(cavalo, procs, feitos, abertaMs, extra, numero, obsOs, kmOs, boxOs, cl, nCarretas, concluidaMs) {
  const itens = procs.map((p, j) => item(p, j + 1, j < feitos));
  const fim = concluidaMs ?? agora;
  const feitoEm = Object.fromEntries(itens.filter((i) => i.feito).map((i, j) => [i.ordem, dt(abertaMs + (fim - abertaMs) * (0.3 + 0.1 * j))]));
  if (concluidaMs) itens.forEach((i, j) => j % 2 === 0 && (i.obs = OBS_ITEM[(numero + j) % OBS_ITEM.length]));
  const os = {
    id: `erp1x${numero}`,
    numero,
    os_erp: `1|${numero}`,
    placa: placaCavalo(cavalo),
    motorista: motoristaDe(cavalo),
    problema: itens.map((i) => i.descricao).join("; "),
    manutencao: "Veículo",
    entrada: dt(abertaMs),
    km: kmOs,
    classificacao: classe(cl),
    box: boxOs,
    itens,
    itens_feitos_em: feitoEm,
    status: concluidaMs ? "concluida" : "aberta",
    aberta_em: dt(abertaMs),
    concluida_em: concluidaMs ? dt(concluidaMs) : null,
    servico_realizado: concluidaMs ? procs.map((p) => CAT[p][3]).join(" ") : null,
    ...extra,
  };
  if (nCarretas) os.carretas = Array.from({ length: nCarretas }, (_, k) => placaCarreta((cavalo + k * 5) % 18));
  if (obsOs >= 0) os.observacoes = OBS_OS[obsOs];
  return os;
}

const ordens = [
  ...ABERTAS.map(([c, procs, feitos, idade, prev, km, box, cl, nc, obs], i) =>
    montar(c, procs, feitos, agora - idade * H, { previsao: dt(agora + prev * H) }, 4101 + i, obs, km, box, cl, nc),
  ),
  ...CONCLUIDAS.map(([c, procs, quando, dur, obs], i) => {
    // Hoje: em fração do dia já decorrido (nunca no futuro); antes: tarde do dia.
    const fim = quando === 0 ? inicioHoje + Math.max(60_000, (agora - inicioHoje) * [0.4, 0.65, 0.9][i]) : inicioHoje - quando * DIA + (9 + (i % 7)) * H;
    return montar(c, procs, procs.length, fim - dur * H, { previsao: dt(fim + 2 * H) }, 4080 + i, obs, 150000 + i * 31700, `B${String(i + 1).padStart(2, "0")}`, i % 4 === 3 ? 1 : 0, i % 3, fim);
  }),
];

// Histórico: 30 ordens antigas, no formato lido por /gestor/historico.
const historico = Array.from({ length: 30 }, (_, i) => {
  const cavalo = (i * 7) % 18;
  const p = (i * 5 + 3) % CAT.length;
  const aberta = inicioHoje - (12 + i * 6) * DIA + (8 + (i % 8)) * H;
  const num = String(3900 - i * 3);
  const o = {
    id: encodeURIComponent(`1|${num}`),
    os: `1|${num}`,
    numero: num,
    aberta: brt(aberta),
    status: "Concluída",
    placa: placaCavalo(cavalo),
    carretas: i % 3 === 0 ? [placaCarreta(i % 18)] : [],
    motorista: motoristaDe(cavalo),
    liberada: brt(aberta + (6 + (i % 5) * 9) * H),
    tipo: i % 4 === 0 ? "Preventiva" : "Corretiva",
    setor: "900 MANUTENÇÃO",
    descricao: CAT[p][1],
    execucao: CAT[p][3],
    veiculo: placaCavalo(cavalo),
  };
  if (i % 5 === 2) o.observacoes = OBS_OS[i % OBS_OS.length];
  return o;
});

const cadastros = [...new Map([...ordens, ...historico].map(({ placa, motorista }) => {
  const id = encodeURIComponent(`${placa}|${motorista.toLocaleUpperCase("pt-BR")}`);
  return [id, { id, placa, motorista }];
})).values()];

// ---- Conferências ----
const placas = [...ordens, ...historico].flatMap((o) => [o.placa, ...(o.carretas ?? [])]);
assert(placas.every((p) => /^[A-Z]{3}[0-9][A-Z][0-9]{2}$/.test(p)), "placa fora do formato Mercosul");
for (const [nome, lista] of [["ordens", ordens], ["historico", historico], ["cadastros", cadastros]]) assert.equal(new Set(lista.map((x) => x.id)).size, lista.length, `ids repetidos em ${nome}`);
assert.equal(new Set(ordens.map((o) => o.numero)).size, ordens.length, "numero repetido");
const abertas = ordens.filter((o) => o.status === "aberta");
const concluidas = ordens.filter((o) => o.status === "concluida");
for (const o of ordens) {
  assert(o.aberta_em.getTime() <= agora, `${o.id}: aberta no futuro`);
  assert(o.itens.length >= 1 && o.itens.length <= 4, `${o.id}: procedimentos`);
  for (const i of o.itens) assert.equal(i.feito, !!o.itens_feitos_em[i.ordem], `${o.id}: itens_feitos_em inconsistente`);
  for (const t of Object.values(o.itens_feitos_em)) assert(t >= o.aberta_em && t <= (o.concluida_em ?? new Date(agora)), `${o.id}: feito_em fora do intervalo`);
}
for (const o of abertas) assert(o.concluida_em === null && o.previsao > o.aberta_em, `${o.id}: aberta inconsistente`);
for (const o of concluidas) {
  assert(o.concluida_em > o.aberta_em && o.concluida_em.getTime() <= agora, `${o.id}: concluida_em inválida`);
  assert(o.itens.every((i) => i.feito) && o.servico_realizado, `${o.id}: concluída incompleta`);
}
const hoje = concluidas.filter((o) => o.concluida_em.getTime() >= inicioHoje).length;
assert.equal(hoje, 3, "devem ser 3 concluídas hoje");
const atrasadas = abertas.filter((o) => o.previsao.getTime() < agora).length;
assert.equal(atrasadas, 5, "devem ser 5 atrasadas");
assert(historico.every((h) => h.liberada > h.aberta), "liberada antes da abertura");
const parcial = abertas.filter((o) => o.itens.some((i) => i.feito) && o.itens.some((i) => !i.feito)).length;

console.log({ projeto, ordens: ordens.length, abertas: abertas.length, atrasadas, concluidas: concluidas.length, concluidas_hoje: hoje, abertas_parciais: parcial, historico: historico.length, cadastros: cadastros.length, usuarios: 2 });
console.log("Exemplo:", JSON.stringify(abertas[0], null, 2));
if (!gravar) {
  console.log("Nada gravado (use --gravar).");
  process.exit(0);
}

// ---- Gravação ----
const senha = process.env.DEMO_SENHA;
if (!senha || senha.length < 8) throw new Error("Defina DEMO_SENHA (mínimo 8 caracteres) para criar os usuários.");
initializeApp({ credential: cert(conta) });
const db = getFirestore();

const escritas = [
  ...ordens.map(({ id, ...o }) => [db.collection("ordens_servico").doc(id), o]),
  ...historico.map(({ id, ...h }) => [db.collection("historico").doc(id), h]),
  [db.doc("contadores/os"), { ultimo: Math.max(...ordens.map((o) => o.numero)) }],
];
for (let i = 0; i < escritas.length; i += 400) {
  const lote = db.batch();
  escritas.slice(i, i + 400).forEach(([ref, dados]) => lote.set(ref, dados));
  await lote.commit();
}
console.log(`Gravadas ${escritas.length} escritas. Pares novos no cadastro:`, await gravarCadastros(db, cadastros));

for (const [email, role] of [["gestor@exemplo.com", "gestor"], ["oficina@exemplo.com", "oficina"]]) {
  const existente = await getAuth().getUserByEmail(email).catch((e) => {
    if (e.code === "auth/user-not-found") return null;
    throw e;
  });
  if (existente) await getAuth().updateUser(existente.uid, { password: senha, emailVerified: true });
  else await getAuth().createUser({ email, password: senha, emailVerified: true });
  await db.doc(`acl/${email}`).set({ role, mustChangePassword: false });
  console.log(`${email}: ${existente ? "senha atualizada" : "conta criada"} (${role}).`);
}
