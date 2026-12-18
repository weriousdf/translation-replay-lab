import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { trial, parseCSV, measures } from './docs/trials.js'

const data = parseCSV(readFileSync(new URL('./docs/traces.csv', import.meta.url), 'utf8'))
const subset = (stage, version) => data.filter(r => r.id.startsWith(stage) && r.version === version)

test('익명 입력 72개, 버전별 기록 132개', () => {
  assert.equal(new Set(data.map(r => r.id)).size, 72)
  assert.equal(data.length, 132)
  assert.equal(new Set(data.map(r => r.version + r.id)).size, data.length)
})

for (const version of ['v1', 'v2']) {
  test(version + ' 고정 평가 24건을 독립 코드로 재현', async () => {
    const rows = subset('E', version)
    assert.equal(rows.length, 24)
    for (const r of rows) {
      const outcome = await trial({
        share: version === 'v2',
        reopen: r.reopen === '1',
        lateError: ['E05', 'E06', 'E17', 'E18'].includes(r.id),
        item: { id: r.id, kind: 'post', language: r.target }
      })
      assert.equal(outcome.calls, Number(r.items_sent), r.id)
      assert.equal(outcome.state, r.final === 'translated' ? 'done' : 'failed', r.id)
    }
  })
}

test('새 질문의 실측치 집계', () => {
  assert.deepEqual(measures(subset('H', 'v1')), { duplicates: 6, sent: 18, translated: 12, median: 6136.5, p95: 7291 })
  assert.deepEqual(measures(subset('H', 'v2')), { duplicates: 0, sent: 12, translated: 12, median: 6186.5, p95: 6470 })
})
