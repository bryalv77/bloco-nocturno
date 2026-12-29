import { initializeApp } from "firebase/app"
import { connectAuthEmulator, getAuth } from "firebase/auth"
import { connectDatabaseEmulator, getDatabase } from "firebase/database"
import { connectStorageEmulator, getStorage } from "firebase/storage"
import { isSupported, getAnalytics } from "firebase/analytics"

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
}

export const firebaseApp = initializeApp(firebaseConfig)
export const auth = getAuth(firebaseApp)
export const database = getDatabase(firebaseApp)
export const storage = getStorage(firebaseApp)

// Local testing against fake data: VITE_EMULATORS=1 pnpm dev
if ((import.meta.env.DEV && import.meta.env.VITE_EMULATORS) || import.meta.env.MODE === "emulator") {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true })
  connectDatabaseEmulator(database, "127.0.0.1", 9000)
  connectStorageEmulator(storage, "127.0.0.1", 9199)
}

isSupported()
  .then((supported) => {
    if (supported) getAnalytics(firebaseApp)
  })
  .catch(() => {})
