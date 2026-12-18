import { test } from 'node:test'
import assert from 'node:assert/strict'
import { trial } from './docs/trials.js'

// GitHub Pages 배포 후 브라우저에서 사용한 별도 조건을 로컬에서 재검증한다.
for (const share of [false, true]) {
  test('공개 예제의 새 모의 항목 12건 · ' + (share ? 'v2' : 'v1'), async () => {
    let sent = 0
    let duplicates = 0
    let failed = 0
    for (let i = 0; i < 12; i++) {
      const result = await trial({
        share,
        reopen: i % 2 === 0,
        lateError: i % 4 === 0,
        item: { language: ['it', 'pt', 'id'][i % 3], kind: 'post', id: 'P' + (i + 1) }
      })
      sent += result.calls
      if (result.calls > 1) duplicates++
      if (result.state === 'failed') failed++
    }
    assert.deepEqual([sent, duplicates, failed], share ? [12, 0, 0] : [18, 6, 3])
  })
}
