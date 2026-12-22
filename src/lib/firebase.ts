import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  sendPasswordResetEmail,
  sendEmailVerification,
  updateProfile,
  signOut,
  onAuthStateChanged,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  type Auth,
  type User,
} from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc, serverTimestamp, type Firestore } from 'firebase/firestore';
import type { UserProfile, ProductItem, CampaignItem, OrderItem, OwnStore, StoreFees } from '../types';
import { cleanFees } from './profit';
import { cleanAds } from './ads';

// Values come from Vite env vars (VITE_ prefix). The Firebase web config is
// public by design; security comes from Firebase Auth rules + server checks.
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

/** True when the Firebase config is present. Without it the site runs in demo mode. */
export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId
);

let app: FirebaseApp | null = null;
let auth: Auth | null = null;

if (isFirebaseConfigured) {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
}

// Firestore database IDs to try, in order. Projects normally use "(default)", but newer
// consoles can create one literally named "default". VITE_FIREBASE_DATABASE_ID overrides both.
const DATABASE_IDS = [import.meta.env.VITE_FIREBASE_DATABASE_ID, '(default)', 'default'].filter(
  (id, i, all): id is string => !!id && all.indexOf(id) === i
);
let workingDb: Firestore | null = null;

function dbFor(id: string): Firestore {
  return getFirestore(app as FirebaseApp, id);
}

export { auth };

function requireAuth(): Auth {
  if (!auth) throw new Error('Login is not configured yet.');
  return auth;
}

export function toUserProfile(user: User): UserProfile {
  const fallbackName = (user.email || 'Seller')
    .split('@')[0]
    .replace(/[._-]/g, ' ')
    .replace(/\b\w/g, (l) => l.toUpperCase());
  let businessName = 'My Store';
  try {
    businessName = localStorage.getItem(`unisell_biz_${user.uid}`) || businessName;
  } catch {
    // ignore storage errors
  }
  return {
    name: user.displayName || fallbackName,
    email: user.email || '',
    businessName,
    plan: 'Free Plan',
    emailVerified: user.emailVerified,
  };
}

export async function signInEmail(email: string, password: string, remember: boolean) {
  const a = requireAuth();
  await setPersistence(a, remember ? browserLocalPersistence : browserSessionPersistence);
  const cred = await signInWithEmailAndPassword(a, email, password);
  return cred.user;
}

export async function registerEmail(
  email: string,
  password: string,
  displayName: string,
  businessName: string
) {
  const a = requireAuth();
  const cred = await createUserWithEmailAndPassword(a, email, password);
  await updateProfile(cred.user, { displayName });
  try {
    if (businessName) localStorage.setItem(`unisell_biz_${cred.user.uid}`, businessName);
  } catch {
    // ignore storage errors
  }
  await sendEmailVerification(cred.user).catch(() => {});
  return cred.user;
}

export async function signInGoogle() {
  const cred = await signInWithPopup(requireAuth(), new GoogleAuthProvider());
  return cred.user;
}

export async function resetPassword(email: string) {
  await sendPasswordResetEmail(requireAuth(), email);
}

export async function logout() {
  if (auth) await signOut(auth);
}

export function watchAuth(cb: (user: User | null) => void) {
  if (!auth) {
    cb(null);
    return () => {};
  }
  return onAuthStateChanged(auth, cb);
}

/** fetch() that adds the signed-in user's Firebase ID token for the server to verify. */
export async function apiFetch(input: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  const current = auth?.currentUser;
  if (current) {
    headers.set('Authorization', `Bearer ${await current.getIdToken()}`);
  }
  return fetch(input, { ...init, headers });
}

/** Turns Firebase error codes into messages a seller can act on. */
export function friendlyAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  const map: Record<string, string> = {
    'auth/invalid-credential': 'Incorrect email or password.',
    'auth/wrong-password': 'Incorrect email or password.',
    'auth/user-not-found': 'No account found with this email.',
    'auth/invalid-email': 'Please enter a valid email address.',
    'auth/email-already-in-use': 'An account with this email already exists. Try signing in.',
    'auth/weak-password': 'Password is too weak. Use at least 8 characters.',
    'auth/too-many-requests': 'Too many attempts. Please wait a few minutes and try again.',
    'auth/popup-closed-by-user': 'Google sign-in was closed before finishing.',
    'auth/popup-blocked': 'Your browser blocked the Google popup. Allow popups and try again.',
    'auth/unauthorized-domain':
      'This website is not yet allowed in Firebase. Add it under Authentication → Settings → Authorised domains.',
    'auth/network-request-failed': 'Network error. Check your connection and try again.',
  };
  return map[code] || (err as Error)?.message || 'Something went wrong. Please try again.';
}

// ---------------------------------------------------------------------------
// Cloud store: one Firestore document per seller at stores/{uid}.
// Security rules must allow each signed-in user to read/write only their own doc.
// ---------------------------------------------------------------------------
export interface CloudStore {
  mode: 'sample' | 'fresh';
  products: ProductItem[];
  campaigns: CampaignItem[];
  /** The seller's real orders. Always empty in sample mode. */
  orders: OrderItem[];
  /** What each marketplace charges. Empty in sample mode. */
  fees: StoreFees;
  /** The seller's own store, set aside while sample mode is on. */
  own: OwnStore | null;
}

/** The signed-in user's id, or null for guests / demo mode. */
export function currentUid(): string | null {
  return auth?.currentUser?.uid ?? null;
}

/** Loads the seller's saved store. Returns null if none exists yet or Firestore is unavailable. */
export async function loadCloudStore(uid: string): Promise<CloudStore | null> {
  if (!app) return null;
  let snap: Awaited<ReturnType<typeof getDoc>> | null = null;
  let lastError: unknown = null;
  for (const id of workingDb ? [] : DATABASE_IDS) {
    try {
      const candidate = dbFor(id);
      snap = await withTimeout(getDoc(doc(candidate, 'stores', uid)), 8000);
      workingDb = candidate;
      console.info(`UNISELL cloud store connected (Firestore database "${id}").`);
      break;
    } catch (err) {
      lastError = err;
      const code = (err as { code?: string })?.code;
      console.warn(`Firestore database "${id}" failed:`, code || '', (err as Error)?.message);
      // A rules problem would fail the same way on any database, so stop here.
      if (code === 'permission-denied' || code === 'unauthenticated') throw err;
    }
  }
  if (workingDb && !snap) snap = await getDoc(doc(workingDb, 'stores', uid));
  if (!snap) throw lastError ?? new Error('No Firestore database reachable.');
  if (!snap.exists()) return null;
  const data = (snap.data() ?? {}) as Partial<CloudStore>;
  return {
    mode: data.mode === 'fresh' ? 'fresh' : 'sample',
    products: Array.isArray(data.products) ? data.products : [],
    campaigns: cleanAds(data.campaigns),
    orders: Array.isArray(data.orders) ? data.orders : [],
    fees: cleanFees(data.fees),
    own: data.own && Array.isArray(data.own.products)
      ? { products: data.own.products, campaigns: cleanAds(data.own.campaigns), orders: data.own.orders ?? [], fees: cleanFees(data.own.fees) }
      : null,
  };
}

export async function saveCloudStore(uid: string, store: CloudStore): Promise<void> {
  const db = workingDb;
  if (!db) throw new Error('Cloud store is not connected.');
  // JSON round-trip drops `undefined` fields, which Firestore rejects.
  const clean = JSON.parse(JSON.stringify(store)) as CloudStore;
  await setDoc(doc(db, 'stores', uid), { ...clean, updatedAt: serverTimestamp() });
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(Object.assign(new Error('Firestore did not respond in time.'), { code: 'timeout' })),
      ms
    );
    promise.then(
      (v) => {
        clearTimeout(timer);
        resolve(v);
      },
      (e) => {
        clearTimeout(timer);
        reject(e);
      }
    );
  });
}
