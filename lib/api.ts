/** Posts JSON to one of the app's routes. Throws on any failure; the routes never explain why. */
export async function post<T>(route: 'turn' | 'answer-key' | 'exam' | 'search', body: unknown): Promise<T> {
  const response = await fetch(`/api/${route}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(70_000),
  })
  if (!response.ok) throw new Error(route)
  return response.json()
}
