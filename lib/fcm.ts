import { deleteDoc, doc, serverTimestamp, setDoc } from "firebase/firestore";
import { getMessaging, isSupported, onMessage, onRegistered, onUnregistered, register } from "firebase/messaging";
import { app, auth, db } from "./firebase";

export const pushDisponivel = async () => "Notification" in window && (await isSupported());

// Registra este aparelho para receber os avisos. Pedir a permissão antes.
// Com o app fechado ou escondido, quem exibe o aviso é o service worker.
export async function ligarPush(aoReceber: (texto: string) => void, aoFalhar: () => void) {
  const messaging = getMessaging(app);
  const parar = [
    onRegistered(messaging, (fid) => {
      const usuario = auth.currentUser;
      if (!usuario) return;
      setDoc(doc(db, "dispositivos", fid), {
        uid: usuario.uid,
        email: usuario.email!.toLowerCase(),
        atualizado_em: serverTimestamp(),
      }).catch(aoFalhar);
    }),
    onUnregistered(messaging, (fid) => void deleteDoc(doc(db, "dispositivos", fid)).catch(() => {})),
    onMessage(messaging, async ({ notification }) => {
      const { title = "OS concluída", body = "" } = notification ?? {};
      aoReceber(`${title}: ${body}`);
      // Com o app visível o FCM não exibe nada sozinho. Este é o escopo do service worker dele.
      const sw = await navigator.serviceWorker.getRegistration("/firebase-cloud-messaging-push-scope");
      await sw?.showNotification(title, { body, icon: "/icone-192.png" });
    }),
  ];
  const desligar = () => parar.forEach((p) => p());
  try {
    await register(messaging, { vapidKey: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY });
  } catch (e) {
    desligar();
    throw e;
  }
  return desligar;
}
