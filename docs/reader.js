// 공개 과제용 모형. 실제 대화 대신 임시 항목 ID만 사용한다.
export function createReader(send) {
  const results = new Map()

  function read(item) {
    const key = JSON.stringify([item.language, item.kind, item.id])
    if (results.has(key)) return Promise.resolve(results.get(key))
    return send(item).then(
      value => {
        results.set(key, value)
        return value
      },
      error => {
        results.delete(key)
        throw error
      }
    )
  }

  return { read }
}
