import { describe, expect, it } from 'vitest'
import { calculateStats, sampleBounties, shortAddress } from './mockData'

describe('mock bounty data helpers', () => {
  it('calculates review dashboard stats', () => {
    expect(calculateStats(sampleBounties)).toEqual({
      open: 1,
      submitted: 1,
      paid: 1,
      locked: 680,
    })
  })

  it('formats Stellar addresses for compact UI slots', () => {
    expect(shortAddress('GABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890')).toBe(
      'GABCDE...67890',
    )
  })
})
