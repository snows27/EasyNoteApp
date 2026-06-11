export function useFirebase() {
  const { $firebaseApp, $firebaseAuth, $firestore } = useNuxtApp()

  return {
    firebaseApp: $firebaseApp,
    firebaseAuth: $firebaseAuth,
    firestore: $firestore,
  }
}
