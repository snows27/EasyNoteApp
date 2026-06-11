export type UserProfile = {
  uid: string
  displayName: string
  email: string
}

export type CurrentUser = UserProfile | null
