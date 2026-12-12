import type { Fact } from './core/notebook'
import { supabase } from './supabase'

/**
 * Sends a class pupil's taught facts and open doubt count to its row in Pupilo Escola. The teacher's panel reads
 * how each fact was taught and when; the server keeps each unchanged fact's first time. Fails quietly: the lesson
 * stays in this browser either way.
 */
export async function syncPupil(pupil: string, notebook: Fact[], doubts: number): Promise<void> {
  const db = supabase()
  if (!db) return
  const facts = notebook.filter((f) => !f.from).map((f) => ({ n: f.n, text: f.text, how: f.how ?? 'typed' }))
  await db.rpc('sync_pupil', { p_pupil: pupil, p_facts: facts, p_doubts: doubts })
}

/** One graded question with the hash of its sealed exam and the receipt `/api/exam` signed for it; `record_exam` refuses a result whose receipt does not match. */
export type Recorded = { no: number; question: string; accepted: boolean; abstained: boolean; exam: string; receipt: string }

/** Records a finished exam round of a class pupil. Fails quietly, like `syncPupil`. */
export async function recordExam(pupil: string, round: number, results: Recorded[], predicted?: number): Promise<void> {
  const db = supabase()
  if (!db) return
  await db.rpc('record_exam', { p_pupil: pupil, p_round: round, p_results: results, p_predicted: predicted ?? null })
}
