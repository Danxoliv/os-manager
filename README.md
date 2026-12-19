# OS Manager

Aplicativo web (PWA) para acompanhar ordens de serviço (OS) de manutenção de uma frota, entre o gestor e a oficina.

> Todos os dados, nomes, placas e números deste repositório são fictícios. A empresa "Transportadora Exemplo" não existe.

## O problema

- A OS em papel se perde no caminho entre a oficina e o gestor.
- O horário em que a OS foi realmente encerrada não fica registrado.
- O gestor só descobre que o serviço terminou quando vai buscar o papel.

## A solução

A OS passa a existir no app. A oficina marca os procedimentos feitos, escreve observações e conclui a OS; o horário de conclusão vem do servidor (não do aparelho) e o gestor recebe uma notificação push. O painel do gestor mostra o que está aberto, o que está atrasado e o que foi concluído.

O fluxo real tem só dois estados: **Aberta -> Concluída**.

## Telas

Painel do gestor, com indicadores, filtros e o detalhe da OS pronto para copiar:

![Painel do gestor com indicadores, lista de ordens e detalhe da OS](docs/painel.png)

A oficina usa o celular para marcar os procedimentos, anotar o que encontrou e concluir:

<p>
  <img src="docs/oficina-lista.png" width="300" alt="Lista de OS abertas na oficina, com andamento e atrasos">
  <img src="docs/oficina-os.png" width="300" alt="Procedimentos de uma OS, com observações e botão Marcar feito">
</p>

Assim que a oficina conclui, a OS aparece no painel sem recarregar a página:

![Painel filtrado pelas OS concluídas](docs/concluida.png)

## Funcionalidades

- **Importação de CSV do ERP** (gestor): sincroniza as OS em andamento e encerradas do relatório do ERP. Cria as novas, atualiza as abertas, fecha as que o ERP já encerrou e nunca reabre uma OS concluída na oficina. Também aceita o CSV de cadastro (placas e motoristas, descartando CPF).
- **Painel do gestor**: indicadores (abertas, atrasadas, concluídas hoje, tempo médio de conclusão), filtros, busca por placa/número/motorista e destaque das OS atrasadas (passaram da previsão de entrega).
- **Tela da oficina**: lista de OS abertas, marcação de cada procedimento como feito, observação por item e conclusão com o serviço realizado (só conclui com todos os itens marcados).
- **Conclusão com horário do servidor** (`serverTimestamp`).
- **Notificação push** (Firebase Cloud Messaging) ao gestor quando a oficina conclui.
- **Copiar por campo**: o gestor copia cada campo da OS, ou todos de uma vez, na ordem das abas do ERP.
- **Histórico**: consulta de ordens antigas importadas do ERP.
- **Papéis**: `gestor`, `oficina` e `admin`, cada um com sua área.

## Segurança

- Regras do Firestore com **negação por padrão** (`firestore.rules`): só acessa quem está logado, com e-mail verificado, sessão de menos de 12 h e presente em `/acl`.
- Os papéis ficam em `/acl/{email}`, escrito apenas por script com conta de serviço.
- **Sessão de 12 horas**, também conferida nas rotas de API (que usam o Admin SDK e ignoram as regras).
- **Troca de senha obrigatória** no primeiro acesso (`mustChangePassword`).

## Stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Firebase (Auth, Firestore, Cloud Messaging), Firebase Admin, PapaParse. Testes com o runner nativo do Node (`node --test`).

## Como rodar

Requer Node 24.

```bash
npm install
cp .env.example .env.local   # preencha com os dados do seu projeto Firebase
```

1. Crie um projeto Firebase com Auth (e-mail/senha), Firestore e Cloud Messaging.
2. Preencha `.env.local` (config web e `FIREBASE_SERVICE_ACCOUNT`, o JSON da conta de serviço em uma linha) e os valores em `public/firebase-messaging-sw.js`.
3. Publique as regras: `node scripts/publicar-regras.mjs`
4. Crie um usuário: `node scripts/criar-usuario.mjs gestor@exemplo.com gestor` (papéis: `gestor`, `oficina`, `admin`). A senha temporária é exibida uma vez e trocada no primeiro acesso.
5. `npm run dev` e abra http://localhost:3000

Para ver o app com dados inventados, use um projeto Firebase com id terminado em `-demo`, defina `DEMO_SENHA` no `.env.local` e rode `node scripts/popular-demo.mjs --gravar`. Ele cria OS, histórico e os usuários `gestor@exemplo.com` e `oficina@exemplo.com`.

Os scripts em `scripts/` operam sobre o banco do projeto configurado em `.env.local`; leia-os antes de rodar. Os de importação (`importar-abertas`, `importar-historico`, `abrir-andamento`) só gravam com `--gravar`.

## Testes

```bash
npm test
```

Cobrem a leitura dos CSV (inclusive descarte de CPF), o plano de sincronização, o resumo do painel, os papéis e o texto copiado.
