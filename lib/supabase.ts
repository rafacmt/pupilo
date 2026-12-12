import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY

let client: SupabaseClient | undefined

/**
 * The browser's Supabase client for Pupilo Escola, or null when the deployment has no Supabase settings. The session
 * is kept under a `pupilo.` key, so "Apagar tudo" signs it out with the rest.
 */
export function supabase(): SupabaseClient | null {
  if (!URL || !KEY) return null
  client ??= createClient(URL, KEY, { auth: { storageKey: 'pupilo.escola.auth', persistSession: true, autoRefreshToken: true } })
  return client
}

/** The signed-in user's id, signing in anonymously first when there is no session. No e-mail, password or CAPTCHA. */
export async function ensureSession(db: SupabaseClient): Promise<string> {
  const { data } = await db.auth.getSession()
  if (data.session) return data.session.user.id
  const { data: signed, error } = await db.auth.signInAnonymously()
  if (error || !signed.user) throw error ?? new Error('No session')
  return signed.user.id
}
