import { describe, expect, it } from 'vitest'
import { err, ok } from './result'

describe('Result', () => {
  it('ok envuelve un valor', () => {
    expect(ok(5)).toEqual({ ok: true, value: 5 })
  })
  it('err envuelve un error', () => {
    expect(err('x')).toEqual({ ok: false, error: 'x' })
  })
})
