import { describe, expect, it } from 'vitest'
import * as domain from './index'

describe('API pública de src/domain (contracts/domain-api.md)', () => {
  it('expone las funciones del contrato', () => {
    for (const name of [
      'validateGame',
      'validateBank',
      'createInitialState',
      'applyAction',
      'getRanking',
      'getStealCandidates',
      'getResponder',
      'getQuestion',
      'isCellUsed',
      'canUndo',
    ]) {
      expect(typeof (domain as Record<string, unknown>)[name]).toBe('function')
    }
  })
})
