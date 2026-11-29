/** The page a class link opens. Its fragment is never sent to the server when the page loads. */
export const CLASS_PATH = '/turma'

/** A link that carries a sealed exam and its topic in the URL fragment, for every student of a class. */
export const classLink = (origin: string, sealed: string, topic: string) => `${origin}${CLASS_PATH}#prova=${sealed}&assunto=${encodeURIComponent(topic)}`

/** The sealed exam and topic of a class link's fragment, or `null` when it is not one. */
export function readClassLink(hash: string): { sealed: string; topic: string } | null {
  const params = new URLSearchParams(hash.replace(/^#/, ''))
  const sealed = params.get('prova') ?? ''
  const topic = (params.get('assunto') ?? '').trim()
  if (!/^[\w-]{20,20000}$/.test(sealed) || !topic || topic.length > 80) return null
  return { sealed, topic }
}
