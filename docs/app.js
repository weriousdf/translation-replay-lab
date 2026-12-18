import { trial, parseCSV, measures } from './trials.js'

const mode = document.querySelector('#mode')
const button = document.querySelector('#run')
const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
const label = { pending: '응답 대기', done: '번역 표시', failed: '번역이 사라짐' }

async function run() {
  button.disabled = mode.disabled = true
  button.textContent = '실행 중…'
  try {
    await Promise.all(['before', 'after'].map(id => {
      const card = document.getElementById(id)
      return trial({
        share: id === 'after', reopen: mode.value !== 'once', lateError: mode.value === 'late',
        item: { language: 'fr', kind: 'post', id: 'demo' }, wait,
        onChange({ calls, state, steps }) {
          card.querySelector('output').textContent = '전송 ' + calls + '회'
          const status = card.querySelector('b')
          status.textContent = label[state]
          status.dataset.state = state
          card.querySelector('ol').replaceChildren(...steps.map(step => {
            const line = document.createElement('li')
            line.textContent = step
            return line
          }))
        }
      })
    }))
  } finally {
    button.textContent = '다시 실행'
    button.disabled = mode.disabled = false
  }
}

async function loadData() {
  const result = await fetch('./traces.csv')
  if (!result.ok) throw Error('missing CSV')
  const rows = parseCSV(await result.text())
  const table = document.createElement('table')
  table.innerHTML = '<thead><tr><th>버전</th><th>중복 항목</th><th>전송 항목</th><th>최종 번역</th><th>중앙값</th><th>p95</th></tr></thead>'
  const body = table.createTBody()
  for (const version of ['v1', 'v2']) {
    const group = rows.filter(row => row.id.startsWith('H') && row.version === version)
    const m = measures(group)
    const tr = body.insertRow()
    const cells = [version, m.duplicates + '건', m.sent + '개', m.translated + '/' + group.length, m.median + ' ms', m.p95 + ' ms']
    cells.forEach(value => { tr.insertCell().textContent = value })
  }
  document.querySelector('#measures').append(table)
}
button.onclick = mode.onchange = run
run()
loadData().catch(() => { document.querySelector('#measures').textContent = '기록을 불러오지 못했습니다. 보고서에서 결과를 확인해 주세요.' })
