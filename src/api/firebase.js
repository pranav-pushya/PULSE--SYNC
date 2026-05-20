import { initializeApp } from 'firebase/app';
import { getFirestore, collection, addDoc,
         serverTimestamp } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyC81BP6zeV1Jfn_g1Bdlv-cDzLhLnQPZvA",
  authDomain: "pulse-sync-2429.firebaseapp.com",
  projectId: "pulse-sync-2429",
  storageBucket: "pulse-sync-2429.firebasestorage.app",
  messagingSenderId: "44880102013",
  appId: "1:44880102013:web:2f42a3e5829a4326df2714"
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
