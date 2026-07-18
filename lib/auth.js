import { auth, db } from "@/lib/firebase";
import {
  GoogleAuthProvider,
  signInWithPopup,
  signOut as firebaseSignOut,
  onAuthStateChanged,
} from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";

// ── equivalent to: User? get currentUser ──
export function getCurrentUser() {
  return auth.currentUser;
}

// ── equivalent to: Stream<User?> get authStateChanges ──
// returns an unsubscribe function, use in useEffect
export function onAuthChange(callback) {
  return onAuthStateChanged(auth, callback);
}

// ── equivalent to: signInWithGoogle() ──
export async function signInWithGoogle() {
  try {
    const provider = new GoogleAuthProvider();
    provider.addScope("email");
    provider.addScope("profile");
    return await signInWithPopup(auth, provider);
  } catch (e) {
    console.error("Google Sign In Error:", e);
    return null;
  }
}

// ── equivalent to: isNewUser(String uid) ──
export async function isNewUser(uid) {
  const snap = await getDoc(doc(db, "users", uid));
  if (!snap.exists()) return true;
  return snap.data()?.isProfileComplete !== true;
}

// ── equivalent to: signOut() ──
export async function signOut() {
  await firebaseSignOut(auth);
}