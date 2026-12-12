import { createHash } from 'node:crypto'

type Env = Record<string, string | undefined>

/**
 * Takes one request from the client's per-minute allowance in the database (`take_hit`), so the limit holds across
 * every serverless instance. The address is sent only as a SHA-256. Fails closed: if the database does not answer
 * in two seconds or refuses, the request is refused. Without the Supabase variables and `ESCOLA_RECEIPT_SECRET`
 * (a local run), it allows the request and only the per-instance limit applies.
 */
export async function sharedAllows(ip: string, limit: number, env: Env = process.env, fetcher: typeof fetch = fetch): Promise<boolean> {
  const url = env.NEXT_PUBLIC_SUPABASE_URL
  const key = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  const secret = env.ESCOLA_RECEIPT_SECRET
  if (!url || !key || !secret) return true
  try {
    const response = await fetcher(`${url}/rest/v1/rpc/take_hit`, {
      method: 'POST',
      headers: { apikey: key, 'content-type': 'application/json' },
      body: JSON.stringify({ p_key: createHash('sha256').update(ip).digest('hex'), p_limit: limit, p_secret: secret }),
      signal: AbortSignal.timeout(2_000),
    })
    return response.ok && (await response.json()) === true
  } catch {
    return false
  }
}
