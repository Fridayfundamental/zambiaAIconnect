import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const apiKey = import.meta.env.VITE_FIREBASE_API_KEY || 'dev-placeholder-key';
const authDomain = import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'localhost';
const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID || 'dev-placeholder-project';

// Warn loudly if env vars are missing to avoid a silent blank screen during local runs
if (
  apiKey === 'dev-placeholder-key' ||
  authDomain === 'localhost' ||
  projectId === 'dev-placeholder-project'
) {
  console.warn(
    '[kwachaAI] Firebase environment variables are not set. ' +
    'Add VITE_FIREBASE_API_KEY, VITE_FIREBASE_AUTH_DOMAIN, and VITE_FIREBASE_PROJECT_ID to your .env. ' +
    'Using placeholder values so the UI can still render.'
  );
}

const firebaseConfig = {
  apiKey,
  authDomain,
  projectId,
};

export const firebaseApp = initializeApp(firebaseConfig);
export const auth = getAuth(firebaseApp);
export const db = getFirestore(firebaseApp);

