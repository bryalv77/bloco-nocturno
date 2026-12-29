import * as React from "react"
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from "firebase/auth"
import { get, ref } from "firebase/database"

import { auth, database } from "@/lib/firebase"

interface AuthContextValue {
  user: User | null
  isAdmin: boolean
  isLoading: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = React.createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = React.useState<{
    user: User | null
    isAdmin: boolean
    isLoading: boolean
  }>({ user: null, isAdmin: false, isLoading: true })

  React.useEffect(() => {
    return onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setSession({ user: null, isAdmin: false, isLoading: false })
        return
      }
      setSession({ user, isAdmin: false, isLoading: true })
      // The database rules enforce this; here it only decides what to render.
      const isAdmin = await get(ref(database, `admins/${user.uid}`))
        .then((snapshot) => snapshot.val() === true)
        .catch(() => false)
      if (auth.currentUser?.uid === user.uid) {
        setSession({ user, isAdmin, isLoading: false })
      }
    })
  }, [])

  const value = React.useMemo<AuthContextValue>(
    () => ({
      ...session,
      login: async (email, password) => {
        await signInWithEmailAndPassword(auth, email, password)
      },
      logout: () => signOut(auth),
    }),
    [session]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = React.useContext(AuthContext)
  if (!context) {
    throw new Error("useAuth deve ser usado dentro de um AuthProvider")
  }
  return context
}
