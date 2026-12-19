// Recebe o push com o app fechado.
// Preencha com a configuração web do SEU projeto Firebase (Configurações do projeto > Seus apps).
// Service workers não leem variáveis de ambiente, por isso os valores ficam aqui.
// Ao atualizar o pacote firebase, atualizar também a versão destas duas linhas.
importScripts("https://www.gstatic.com/firebasejs/13.4.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/13.4.0/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "",
  authDomain: "",
  projectId: "",
  storageBucket: "",
  messagingSenderId: "",
  appId: "",
});

// Mensagens com "notification" são exibidas sozinhas; não chamar showNotification aqui.
firebase.messaging();
