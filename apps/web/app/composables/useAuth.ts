import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth'
import type { User } from 'firebase/auth'
import type { CurrentUser } from '@/types/user'

let authListenerInitialized = false

export function useAuth() {
  const { firebaseAuth } = useFirebase()

  const currentUser = useState<CurrentUser>('auth-current-user', () => null)
  const authReady = useState<boolean>('auth-ready', () => false)
  const authPending = useState<boolean>('auth-pending', () => false)
  const authError = useState<string | null>('auth-error', () => null)

  const currentUserName = computed(() => currentUser.value?.displayName ?? null)
  const isAuthenticated = computed(() => Boolean(currentUser.value))

  function initAuth() {
    if (!import.meta.client || authListenerInitialized) {
      return
    }

    onAuthStateChanged(firebaseAuth, (user) => {
      currentUser.value = mapFirebaseUser(user)
      authReady.value = true
    })

    authListenerInitialized = true
  }

  async function signInWithGoogle() {
    authPending.value = true
    authError.value = null

    try {
      const provider = new GoogleAuthProvider()
      await signInWithPopup(firebaseAuth, provider)
    } catch (error) {
      authError.value = error instanceof Error ? error.message : 'Google sign-in failed.'
      throw error
    } finally {
      authPending.value = false
    }
  }

  async function logout() {
    authPending.value = true
    authError.value = null

    try {
      await signOut(firebaseAuth)
    } catch (error) {
      authError.value = error instanceof Error ? error.message : 'Logout failed.'
      throw error
    } finally {
      authPending.value = false
    }
  }

  return {
    authError,
    authPending,
    authReady,
    currentUser,
    currentUserName,
    initAuth,
    isAuthenticated,
    logout,
    signInWithGoogle,
  }
}

function mapFirebaseUser(user: User | null): CurrentUser {
  if (!user) {
    return null
  }

  return {
    uid: user.uid,
    displayName: user.displayName ?? user.email ?? 'Unnamed user',
    email: user.email ?? '',
  }
}
