import { describe, expect, it } from 'vitest'
import { deepFreeze } from './deepFreeze'

describe('deepFreeze', () => {
  it('congela objetos y arrays anidados', () => {
    const obj = deepFreeze({ a: { b: [1, { c: 2 }] } })
    expect(() => {
      ;(obj.a as { b: unknown[] }).b.push(3)
    }).toThrow()
    expect(() => {
      ;(obj.a.b[1] as { c: number }).c = 5
    }).toThrow()
  })
})
