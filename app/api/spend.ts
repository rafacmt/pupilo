const LIMIT = { material: 50, assignment: 10 } as const

async function takeSpend(name: keyof typeof LIMIT): Promise<boolean> {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  const secret = process.env.ESCOLA_RECEIPT_SECRET
  if (!base || !key || !secret) return false
  try {
    const response = await fetch(`${base}/rest/v1/rpc/take_spend`, {
      method: 'POST',
      headers: { apikey: key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_name: name, p_limit: LIMIT[name], p_secret: secret }),
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(3_000),
    })
    return response.ok && (await response.json()) === true
  } catch {
    return false
  }
}

export async function spendRefusal(name: keyof typeof LIMIT, locale: 'pt' | 'en'): Promise<Response | undefined> {
  if (await takeSpend(name)) return
  return Response.json({ error: locale === 'en' ? 'Try again later.' : 'Tente de novo mais tarde.' }, { status: 429 })
}
