import { z } from 'zod'
import type { Locale } from '../../../../lib/core/locale'
import type { ClassGap } from '../../../../lib/escola'
import { type CachedSearch, type ClassPupil, cachedSources, factsBehind, type GapSources, gapsToLookUp, SOURCES_SHOWN } from '../../../../lib/gapSources'
import { searchSources } from '../../../../lib/sources'
import { locale, route } from '../../input'

export const maxDuration = 60

type Overview = { assignments: { id: string; topic: string }[]; gaps: ClassGap[] }

/** A call to the class backend as the teacher: their session decides, through row level security, what can be read or written. */
async function asTeacher<T>(path: string, token: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? ''
  const response = await fetch(`${base}/rest/v1/${path}`, {
    method: init.method ?? 'GET',
    headers: { apikey: key, authorization: `Bearer ${token}`, 'content-type': 'application/json', prefer: 'return=minimal' },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    signal: AbortSignal.timeout(10_000),
  })
  if (!response.ok) throw new Error(`supabase ${response.status}`)
  const text = await response.text()
  return (text ? JSON.parse(text) : undefined) as T
}

/**
 * For the class's most missed questions: the facts its students' pupils were taught that sit behind the missed answers,
 * and up to two pages from trusted school sites about the question. Only the question and the topic go to the search,
 * never a student's name or words. A question searched in the last day is answered from the class's insights.
 */
async function gapSources(classId: string, token: string, language: Locale): Promise<{ gaps: GapSources[] }> {
  const overview = await asTeacher<Overview>('rpc/class_overview', token, { method: 'POST', body: { p_class: classId } })
  const gaps = gapsToLookUp(overview.gaps)
  if (!gaps.length) return { gaps: [] }
  const ids = [...new Set(gaps.map((g) => g.assignment_id))].join(',')
  const [pupils, cache] = await Promise.all([
    asTeacher<ClassPupil[]>(`pupils?select=assignment_id,facts,attempts(round,question_no,accepted)&assignment_id=in.(${ids})`, token),
    asTeacher<CachedSearch[]>(
      `insights?select=assignment_id,created_at,payload&class_id=eq.${classId}&kind=eq.gap&created_at=gte.${new Date(Date.now() - 864e5).toISOString()}&order=created_at.desc&limit=50`,
      token,
    ),
  ])
  const topicOf = (id: string) => overview.assignments.find((a) => a.id === id)?.topic ?? ''
  return {
    gaps: await Promise.all(
      gaps.map(async (gap) => {
        const topic = topicOf(gap.assignment_id)
        let sources = cachedSources(cache, gap, topic, language)
        if (!sources) {
          const found = await searchSources(gap.question, topic, language, process.env.FIRECRAWL_API_KEY ?? '').catch(() => undefined)
          sources = found?.slice(0, SOURCES_SHOWN) ?? []
          if (found)
            await asTeacher('insights', token, {
              method: 'POST',
              body: {
                class_id: classId,
                assignment_id: gap.assignment_id,
                kind: 'gap',
                payload: { question_no: gap.question_no, question: gap.question, topic, locale: language, sources },
              },
            })
        }
        return { ...gap, facts: factsBehind(gap, pupils, topic, language), sources }
      }),
    ),
  }
}

const bearer = (request: Request) => request.headers.get('authorization')?.match(/^Bearer ([\w.-]{20,4096})$/)?.[1]

/**
 * POST with the teacher's session as `Authorization: Bearer <token>` and `{ classId, locale }`. Answers 404 when the
 * search or the class backend is not configured, and 401 without a session.
 */
export async function POST(request: Request) {
  if (!process.env.FIRECRAWL_API_KEY || !process.env.NEXT_PUBLIC_SUPABASE_URL) return Response.json({ error: 'Busca desligada.' }, { status: 404 })
  const token = bearer(request)
  if (!token) return Response.json({ error: 'Entre primeiro.' }, { status: 401 })
  return route(z.object({ classId: z.uuid(), locale }), ({ classId, locale }) => gapSources(classId, token, locale))(request)
}
