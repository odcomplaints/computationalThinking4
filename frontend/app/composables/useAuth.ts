import { createClient, type User } from '@supabase/supabase-js'

// Sign-in with Google through Supabase Auth. The backend reads the access token
// to find out who is asking.
let supabase: ReturnType<typeof createClient> | undefined
let ready: Promise<void>

export function useAuth() {
  const user = useState<User | null>('user', () => null)

  if (!supabase) {
    const { supabaseUrl, supabaseKey } = useRuntimeConfig().public
    supabase = createClient(supabaseUrl, supabaseKey)
    // Resolves once a stored session, or one from returning from Google, has been read.
    ready = supabase.auth.getSession().then(({ data }) => {
      user.value = data.session?.user ?? null
    })
    supabase.auth.onAuthStateChange((_event, session) => {
      user.value = session?.user ?? null
    })
  }

  function signIn() {
    return supabase!.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.href } })
  }

  function signOut() {
    return supabase!.auth.signOut()
  }

  // Refreshes the token first if it has expired.
  async function accessToken() {
    const { data } = await supabase!.auth.getSession()
    return data.session?.access_token
  }

  return { user, ready, signIn, signOut, accessToken }
}
