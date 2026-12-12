// Rebuilds data/bncc/ciencias.json from the homologated BNCC with Firecrawl's agent, one job per stage.
import { writeFileSync } from 'node:fs'
import { setTimeout } from 'node:timers/promises'
import data from '../data/bncc/ciencias.json'

const KEY = process.env.FIRECRAWL_API_KEY
if (!KEY) throw new Error('FIRECRAWL_API_KEY is not set')

const PDF = 'https://piracicaba.sp.gov.br/wp-content/uploads/2024/10/BNCC.pdf'
const AGENT = 'https://api.firecrawl.dev/v2/agent'

const skill = (extra: Record<string, unknown>, required: string[]) => ({
  type: 'object',
  properties: {
    source_url: { type: 'string' },
    skills: {
      type: 'array',
      items: { type: 'object', properties: { code: { type: 'string' }, text: { type: 'string' }, ...extra }, required: ['code', 'text', ...required] },
    },
  },
  required: ['source_url', 'skills'],
})

const JOBS = {
  EF: {
    prompt:
      'Extract EVERY habilidade of the BNCC for the component Ciências, Ensino Fundamental Anos Finais (EF06CI01..EF06CI14, EF07CI01..EF07CI16, EF08CI01..EF08CI16, EF09CI01..EF09CI17). For each: the exact code, the year (6-9), the unidade temática, the objetos de conhecimento, and the full official text in Portuguese, verbatim, without the code. Use only the official MEC source.',
    schema: skill({ year: { type: 'integer' }, unit: { type: 'string' }, object: { type: 'string' } }, ['year', 'unit', 'object']),
  },
  EM: {
    prompt:
      'Extract EVERY habilidade of the BNCC for Ensino Médio, Ciências da Natureza e suas Tecnologias (EM13CNT101–107, EM13CNT201–209, EM13CNT301–310, on printed pages 555 and 557–560). For each: the exact code, the competência específica (1, 2 or 3), and the full official text in Portuguese, verbatim, without the code. Use only the linked MEC document.',
    schema: skill({ competence: { type: 'integer' } }, ['competence']),
  },
}

/** Words the extraction got wrong in the last run, set to the official wording. */
const CORRECTIONS: [string, string, string][] = [
  ['EF07CI14', 'para sua presença.', 'para sua preservação.'],
  ['EF09CI16', 'interplanetatórias', 'interplanetárias'],
]

type Raw = { code: string; text: string; year?: number; unit?: string; object?: string; competence?: number }

async function extract({ prompt, schema }: (typeof JOBS)['EF'], signal: AbortSignal): Promise<Raw[]> {
  const headers = { authorization: `Bearer ${KEY}`, 'content-type': 'application/json' }
  const start = await fetch(AGENT, {
    method: 'POST',
    headers,
    body: JSON.stringify({ prompt, urls: [PDF], schema, maxCredits: 1500 }),
    signal,
  })
  if (!start.ok) throw new Error(`firecrawl start: HTTP ${start.status}`)
  const { id } = (await start.json()) as { id?: string }
  if (typeof id !== 'string' || !/^[\w-]+$/.test(id)) throw new Error('firecrawl did not return a valid job ID')
  for (;;) {
    await setTimeout(15_000, undefined, { signal })
    const response = await fetch(`${AGENT}/${id}`, { headers, signal })
    if (!response.ok) throw new Error(`firecrawl poll: HTTP ${response.status}`)
    const job = (await response.json()) as { status: string; data?: { skills: Raw[] } }
    if (job.status === 'completed' && Array.isArray(job.data?.skills)) return job.data.skills
    if (job.status !== 'processing' && job.status !== 'queued') throw new Error('firecrawl agent did not return skills')
  }
}

const stop = new AbortController()
const deadline = AbortSignal.timeout(10 * 60_000)
const signal = AbortSignal.any([stop.signal, deadline])
const [ef, em] = await Promise.all([extract(JOBS.EF, signal), extract(JOBS.EM, signal)])
  .catch((error: unknown) => {
    if (deadline.aborted) throw new Error('firecrawl extraction timed out')
    throw error
  })
  .finally(() => stop.abort())
for (const [stage, extracted] of [
  ['EF', ef],
  ['EM', em],
] as const) {
  const expected = data.skills.filter((s) => s.stage === stage)
  const codes = new Set(extracted.map((s) => s.code))
  if (extracted.length !== expected.length || expected.some((s) => !codes.has(s.code))) {
    throw new Error(`firecrawl returned an incomplete or invalid ${stage} code set`)
  }
}
const fixed = (s: Raw) => CORRECTIONS.reduce((text, [code, from, to]) => (code === s.code ? text.replace(from, to) : text), s.text)
const skills = [
  ...ef.map((s) => ({ code: s.code, stage: 'EF', year: s.year, unit: s.unit, objects: s.object, text: fixed(s) })),
  ...em.map((s) => ({ code: s.code, stage: 'EM', year: null, unit: `Competência específica ${s.competence}`, objects: null, text: fixed(s) })),
]
const today = new Date().toISOString().slice(0, 10)
writeFileSync(
  'data/bncc/ciencias.json',
  `${JSON.stringify(
    {
      name: 'BNCC · Ciências (Ensino Fundamental, anos finais) e Ciências da Natureza e suas Tecnologias (Ensino Médio)',
      publisher: 'Ministério da Educação (MEC), Base Nacional Comum Curricular',
      sources: [PDF],
      extracted: today,
      method: `Firecrawl agent (/v2/agent) with the JSON schema in scripts/bncc.ts, seeded with the homologated MEC PDF. Corrections applied by the script: ${CORRECTIONS.map((c) => c[0]).join(', ')}.`,
      skills,
    },
    null,
    2,
  )}\n`,
)
console.log(`${skills.length} skills written`)
