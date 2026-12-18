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
  const reader = createReader(async () => ++calls, { share: false })
  await Promise.all([reader.read(item), reader.read(item)])
  assert.equal(calls, 2)
})

test('실패한 작업은 공유 목록에서 제거되어 다음 열람이 성공한다', async () => {
  let calls = 0
  const reader = createReader(async () => {
    if (++calls === 1) throw Error('offline')
    return 2
  })
  const first = reader.read(item)
  assert.equal(first, reader.read(item))
  await assert.rejects(first)
  assert.equal(await reader.read(item), 2)
})

test('언어, 종류, 항목이 다르면 합치지 않는다', async () => {
  let calls = 0
  const reader = createReader(async () => ++calls)
  const other = [{ language: 'de' }, { kind: 'place' }, { id: 'S02' }]
  await Promise.all([{}, ...other].map(change => reader.read({ ...item, ...change })))
  assert.equal(calls, 4)
})
