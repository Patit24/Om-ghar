/* ==========================================================================
   Om Ghar Interior - Firebase Configuration (Project: om-ghar)
   ========================================================================== */

import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js';
import { getAnalytics } from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-analytics.js';
import { getFirestore } from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js';
import { getStorage } from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-storage.js';
import { getAuth } from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js';

const firebaseConfig = {
  apiKey: 'AIzaSyAyKsVRf0RkgcYKCIJuUP3rCfHAoILWQwE',
  authDomain: 'om-ghar.firebaseapp.com',
  projectId: 'om-ghar',
  storageBucket: 'om-ghar.firebasestorage.app',
  messagingSenderId: '540003352912',
  appId: '1:540003352912:web:51dd15ed519093d39c6c55',
  measurementId: 'G-PXCLSBX915'
};

export const app = initializeApp(firebaseConfig);
export const analytics = typeof window !== 'undefined' ? getAnalytics(app) : null;
export const db = getFirestore(app);
export const storage = getStorage(app);
export const auth = getAuth(app);
