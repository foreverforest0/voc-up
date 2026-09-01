import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Firebase Web config. These values are safe to expose in client-side code —
// Firebase access control is enforced via Firestore/Auth security rules, not
// by hiding this config. See: https://firebase.google.com/docs/projects/api-keys
const firebaseConfig = {
  apiKey: 'AIzaSyBv7dzMXZwlAVo0ugN3JRjDtFib33URbPo',
  authDomain: 'vocab-e1e70.firebaseapp.com',
  databaseURL: 'https://vocab-e1e70-default-rtdb.firebaseio.com',
  projectId: 'vocab-e1e70',
  storageBucket: 'vocab-e1e70.firebasestorage.app',
  messagingSenderId: '649460229924',
  appId: '1:649460229924:web:3025550edd36304bf575b1',
};

export const firebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(firebaseApp);
export const db = getFirestore(firebaseApp);
