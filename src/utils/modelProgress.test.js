import { describe, expect, it } from 'vitest'
import { modelProgressSnapshot, reportModelProgress, subscribeModelProgress, waitForModel } from './modelProgress.js'

describe('가구 3D 모델 받기 진행', () => {
  it('기다리는 모델의 받은 양을 합치고, 끝나면 뺀다', () => {
    let calls = 0
    const off = subscribeModelProgress(() => { calls += 1 })
    const doneA = waitForModel('/a.glb')
    const doneB = waitForModel('/b.glb')
    reportModelProgress('/a.glb', { loaded: 10, total: 40, lengthComputable: true })
    reportModelProgress('/b.glb', { loaded: 5, total: 20, lengthComputable: true })
    expect(modelProgressSnapshot()).toEqual({ loaded: 15, total: 60, count: 2 })
    doneA()
    expect(modelProgressSnapshot()).toEqual({ loaded: 5, total: 20, count: 1 })
    doneB()
    expect(modelProgressSnapshot().count).toBe(0)
    expect(calls).toBeGreaterThan(0)
    off()
  })

  it('전체 크기를 모르는 모델이 있으면 total은 0, 같은 주소는 한 번만 센다', () => {
    const d1 = waitForModel('/c.glb')
    const d2 = waitForModel('/c.glb')
    reportModelProgress('/c.glb', { loaded: 7, total: 0, lengthComputable: false })
    expect(modelProgressSnapshot()).toEqual({ loaded: 7, total: 0, count: 1 })
    d1()
    expect(modelProgressSnapshot().count).toBe(1)
    d2()
    expect(modelProgressSnapshot().count).toBe(0)
  })

  it('기다리지 않는 모델의 진행은 무시한다', () => {
    reportModelProgress('/x.glb', { loaded: 1, total: 2, lengthComputable: true })
    expect(modelProgressSnapshot().count).toBe(0)
  })
})
