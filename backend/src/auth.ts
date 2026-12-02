import type { Context } from 'hono'
import { saveProfile, userFromToken } from './storage.js'

// Who sent the request, read from the Supabase token the frontend sends along.
// Returns undefined if nobody is signed in.
export async function signedInUser(c: Context) {
  const token = c.req.header('Authorization')?.replace('Bearer ', '')
  if (!token) return undefined
  const user = await userFromToken(token)
  if (!user?.email) return undefined
  // Google puts the name and picture into the metadata; they are only shown, never used to decide access.
  const { full_name, avatar_url } = user.user_metadata
  return saveProfile({ id: user.id, email: user.email, name: full_name ?? user.email, avatarUrl: avatar_url })
}
