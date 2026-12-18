import { createReader } from './reader.js'

// 첫 요청이 출발한 뒤 재열람한다. 실패를 주입하는 경우에도 첫 성공을 먼저 표시한다.
export async function trial({ share, reopen, lateError, item, wait = async () => {}, onChange = () => {} }) {
  let calls = 0
  let state = 'pending'
  const steps = []
  function record(label) {
    steps.push(label)
    onChange({ calls, state, steps: [...steps] })
  }
  const responses = []
  const reader = createReader(() => {
    calls++
    record(calls === 1 ? '첫 번역 요청' : '같은 항목 중복 전송')
    return new Promise((resolve, reject) => responses.push({ resolve, reject }))
  }, { share })
  const display = (task, label) => task.then(() => {
    state = 'done'
    record(label)
  }, () => {
    state = 'failed'
    record('늦은 오류로 번역 소실')
  })

  const first = display(reader.read(item), '첫 번역 표시')
  await wait(300)
  let second
  if (reopen) {
    record('응답 전에 글 다시 열기')
    second = display(reader.read(item), share ? '다시 연 화면에도 같은 결과 표시' : '두 번째 번역 표시')
    await wait(300)
    if (calls === 1) record('첫 요청 공유')
  }
  responses[0].resolve('ok')
  await first
  if (responses.length > 1) {
    await wait(450)
    if (lateError) responses[1].reject(Error('simulated'))
    else responses[1].resolve('ok')
  }
  await second
  return { calls, state }
}

export function parseCSV(csv) {
  const [header, ...lines] = csv.trim().split(/\r?\n/)
  const keys = header.split(',')
  return lines.map(line => {
    const fields = line.split(',')
    return Object.fromEntries(keys.map((key, i) => [key, fields[i]]))
  })
}

export function measures(rows) {
  const times = rows.map(row => row.first_translation_ms).filter(Boolean).map(Number).sort((a, b) => a - b)
  const mid = Math.floor(times.length / 2)
  return {
    duplicates: rows.filter(row => Number(row.items_sent) > 1).length,
    sent: rows.reduce((sum, row) => sum + Number(row.items_sent), 0),
    translated: rows.filter(row => row.final === 'translated').length,
    median: (times[mid] + times[Math.floor((times.length - 1) / 2)]) / 2,
    p95: times[Math.ceil(times.length * 0.95) - 1]
  }
}
