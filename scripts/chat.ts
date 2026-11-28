import { createInterface } from 'node:readline'
import { type AnswerKey, doubt, generateAnswerKey, takeExam } from '../lib/core/exam'
import { because, spoken } from '../lib/core/lines'
import type { Temperament } from '../lib/core/moves'
import type { Fact, Guess } from '../lib/core/notebook'
import { preparedAnswerKey } from '../lib/core/prepared'
import { teach } from '../lib/core/turn'

const topic = process.argv[2] ?? 'De onde vem a massa de uma planta'
const temperament = (process.argv[3] ?? 'curious') as Temperament
console.log(`Oi! Quero virar especialista em ${topic}. Me ensina? (/prova para testar, /sair para sair)\n`)

let notebook: Fact[] = []
let last = ''
let pending: Guess | null = null
let turn = 0
let key: AnswerKey | null = null
const input = createInterface({ input: process.stdin })
process.stdout.write('você> ')
for await (const line of input) {
  const message = line.trim()
  if (message === '/sair') break
  if (message === '/prova') {
    key ??= preparedAnswerKey(topic) ?? (await generateAnswerKey(topic))
    const results = await takeExam(key, notebook)
    for (const r of results) console.log(`${r.right ? '✓' : '✗'} ${r.question.examiner}: ${r.question.question}\n    pupilo: ${r.answer}`)
    console.log(`\nNota: ${results.filter((r) => r.right).length} de 6\n`)
    for (const r of results.filter((r) => !r.right)) console.log(`pupilo> ${doubt(r)}`)
    process.stdout.write('você> ')
    continue
  }
  const result = await teach(topic, notebook, message, last, turn + 1, temperament, pending)
  if (result.move !== null && result.move !== 'chat') turn++
  notebook = result.notebook
  pending = result.lines.find((l) => l.guess)?.guess ?? null
  last = spoken(result.lines)
  console.log(`  [${result.move ?? 'answer'}] ${notebook.map((f) => `${f.n}. ${f.text}${f.from ? ` (${because(f.from)})` : ''}`).join(' | ')}`)
  console.log(`pupilo> ${last}\n`)
  process.stdout.write('você> ')
}
input.close()
