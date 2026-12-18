import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createReader } from './docs/reader.js'

const item = { language: 'fr', kind: 'post', id: 'S01' }

test('완료된 결과는 재사용한다', async () => {
  let calls = 0
  const reader = createReader(async () => ++calls)
  assert.equal(await reader.read(item), 1)
  assert.equal(await reader.read(item), 1)
})

test('v1에서는 응답 전에 글을 다시 열면 두 번 전송된다', async () => {
  let calls = 0
  const reader = createReader(async () => ++calls)
  await Promise.all([reader.read(item), reader.read(item)])
  assert.equal(calls, 2)
})
