import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  PhoneAuthProvider,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signInWithPopup as fbSignInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInAnonymously,
  signOut as fbSignOut,
  onAuthStateChanged as fbOnAuthStateChanged
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  addDoc,
  query,
  orderBy,
  onSnapshot,
  serverTimestamp,
  doc,
  setDoc,
  getDoc,
  updateDoc,
  arrayUnion,
  arrayRemove,
  deleteDoc
} from 'firebase/firestore';
import {
  getDatabase,
  ref as fbRef,
  push as fbPush,
  onValue as fbOnValue,
  set as fbSet,
  update as fbUpdate,
  get as fbGet,
  remove as fbRemove,
  onDisconnect as fbOnDisconnect
} from 'firebase/database';

// Live Firebase Configuration (uses Vite env vars when set, with public project web config fallback)
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyDBl0rCWjbTlD8MTFGiWmBG3xe5uyetpvY',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'dsa-notes-380b7.firebaseapp.com',
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL || 'https://dsa-notes-380b7-default-rtdb.firebaseio.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'dsa-notes-380b7',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'dsa-notes-380b7.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '993843644664',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:993843644664:web:49283d738ae90de371930d'
};

const hasCoreConfig = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);
const hasRtdbConfig = Boolean(hasCoreConfig && firebaseConfig.databaseURL);

let app = null;
let auth = null;
let db = null;
let rtdb = null;

if (hasCoreConfig) {
  try {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
    if (hasRtdbConfig) {
      rtdb = getDatabase(app);
    }
  } catch (err) {
    console.warn('Firebase initialization skipped (running in local sync mode):', err?.message || err);
  }
}

export { auth, db, rtdb };
export const isFirebaseConfigured = Boolean(app && auth);
export const isRtdbConfigured = Boolean(rtdb);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account',
  auth_type: 'reauthenticate'
});

// Safe Auth wrappers (never crash app if Firebase env vars are missing)
export function onAuthStateChanged(authInstance, callback) {
  if (!authInstance) {
    callback(null);
    return () => {};
  }
  return fbOnAuthStateChanged(authInstance, callback);
}

export function signInWithPopup(authInstance, provider) {
  if (!authInstance) {
    return Promise.reject(new Error('Firebase Auth is not configured.'));
  }
  return fbSignInWithPopup(authInstance, provider);
}

export function signOut(authInstance) {
  if (!authInstance) return Promise.resolve();
  return fbSignOut(authInstance);
}

// Safe RTDB wrappers (fall back cleanly to local/cross-tab sync when rtdb is null)
export function ref(rtdbInstance, path) {
  if (!rtdbInstance) return null;
  return fbRef(rtdbInstance, path);
}

export function push(targetRef, value) {
  if (!targetRef) return Promise.resolve(null);
  return fbPush(targetRef, value);
}

export function onValue(targetRef, callback, cancelCallback) {
  if (!targetRef) return () => {};
  return fbOnValue(targetRef, callback, cancelCallback);
}

export function set(targetRef, value) {
  if (!targetRef) return Promise.resolve();
  return fbSet(targetRef, value);
}

export function update(targetRef, value) {
  if (!targetRef) return Promise.resolve();
  return fbUpdate(targetRef, value);
}

export function get(targetRef) {
  if (!targetRef) {
    return Promise.resolve({
      exists: () => false,
      val: () => null
    });
  }
  return fbGet(targetRef);
}

export function remove(targetRef) {
  if (!targetRef) return Promise.resolve();
  return fbRemove(targetRef);
}

export function onDisconnect(targetRef) {
  if (!targetRef) {
    return {
      update: () => Promise.resolve(),
      remove: () => Promise.resolve(),
      set: () => Promise.resolve()
    };
  }
  return fbOnDisconnect(targetRef);
}

export {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInAnonymously,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  PhoneAuthProvider,
  collection,
  addDoc,
  query,
  orderBy,
  onSnapshot,
  serverTimestamp,
  doc,
  setDoc,
  getDoc,
  updateDoc,
  arrayUnion,
  arrayRemove,
  deleteDoc
};
