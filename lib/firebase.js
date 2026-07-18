import { initializeApp, getApps } from 'firebase/app'
import { getFirestore } from 'firebase/firestore'
import { getAuth, GoogleAuthProvider } from 'firebase/auth'
import { getStorage } from 'firebase/storage'

const firebaseConfig = {
  apiKey: "AIzaSyDzYOVxwZl8YU7nPbPrXEj1EYXNj8vNG3U",
  authDomain: "fasthands-25f4c.firebaseapp.com",
  projectId: "fasthands-25f4c",
  storageBucket: "fasthands-25f4c.firebasestorage.app",
  messagingSenderId: "382721526757",
  appId: "1:382721526757:web:6b6809a5c5a99ee2abfd0c"
}

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0]

export const db             = getFirestore(app)
export const auth           = getAuth(app)
export const storage        = getStorage(app)
export const googleProvider = new GoogleAuthProvider()