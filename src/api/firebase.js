import { initializeApp } from 'firebase/app';
import { getFirestore, collection, addDoc,
         serverTimestamp } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

export async function saveFeedback(data) {
  try {
    const docRef = await addDoc(
      collection(db, 'feedback'),
      {
        name: data.name,
        email: data.email,
        subject: data.subject,
        message: data.message,
        timestamp: serverTimestamp(),
        source: 'pulse-sync-web'
      }
    );
    console.log('Feedback saved:', docRef.id);
    return { success: true, id: docRef.id };
  } catch (err) {
    console.error('Firestore error:', err);
    return { success: false, error: err.message };
  }
}
