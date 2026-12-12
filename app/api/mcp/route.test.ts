import { describe, expect, it } from 'vitest'
import { POST } from './route'

const rpc = (body: object) =>
  POST(
    new Request('http://localhost/api/mcp', {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', 'mcp-protocol-version': '2025-06-18' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, ...body }),
    }),
  )

describe('MCP server', () => {
  it('lists the three tools', async () => {
    const text = await (await rpc({ method: 'tools/list' })).text()
    const names = JSON.parse(text.split('data: ')[1]).result.tools.map((t: { name: string }) => t.name)
    expect(names).toEqual(['teach', 'seal_exam', 'ask_exam_question'])
  })
})
