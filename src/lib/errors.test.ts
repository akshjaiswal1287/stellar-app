import { describe, expect, it } from 'vitest'
import { classifyError } from './errors'

describe('classifyError', () => {
  it('recognizes a missing wallet', () => {
    expect(classifyError(new Error('Freighter extension not installed')).type).toBe(
      'wallet_not_found',
    )
  })

  it('recognizes rejected wallet requests', () => {
    expect(classifyError(new Error('User rejected the request')).type).toBe(
      'wallet_rejected',
    )
  })

  it('recognizes insufficient balance failures', () => {
    expect(classifyError(new Error('op_underfunded insufficient balance')).type).toBe(
      'insufficient_balance',
    )
  })
})
