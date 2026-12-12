import { describe, it, expect } from 'vitest'
import { onlineOptimum, onlineFromState, lockNowCount, feedLastDp } from '../../src/math/dp.ts'
import { feedLastGrade3 } from '../../src/math/chunked.ts'

describe('adaptive (online) DP anchors', () => {
  it('slot-aware online optimum le250 = 1.06574%', () => {
    expect(onlineOptimum('le250') * 100).toBeCloseTo(1.06574, 4)
  }, 20000)

  it('slot-aware online optimum eq250 = 0.85921%', () => {
    expect(onlineOptimum('eq250') * 100).toBeCloseTo(0.85921, 4)
  }, 20000)

  it('DP feed-last independently reproduces the chunked feed-last values', () => {
    expect(feedLastDp('le250') * 100).toBeCloseTo(0.10239, 5)
    expect(feedLastDp('eq250') * 100).toBeCloseTo(0.06682, 5)
    expect(feedLastDp('le250')).toBeCloseTo(feedLastGrade3('le250'), 10)
    expect(feedLastDp('eq250')).toBeCloseTo(feedLastGrade3('eq250'), 10)
  }, 20000)

  it('the online optimum beats feed-last', () => {
    expect(onlineOptimum('le250')).toBeGreaterThan(feedLastDp('le250'))
  }, 20000)
})

describe('fourth-lock accrued-slot feasibility (a <= 8r - 361)', () => {
  it('forbids an infeasible fourth lock when accrued slots fall short', () => {
    // At rank 49, a = 34 needs (361 - 245 + 34)/3 = 50 slots when only 49 exist.
    expect(lockNowCount(49, 34, [2], 'le250')).toBe(0)
    expect(onlineFromState(49, 34, [2], 'le250')).toBeCloseTo(11 / 32, 10)

    // At rank 48, a = 29 needs (361 - 240 + 29)/3 = 50 slots when only 48 exist.
    expect(lockNowCount(48, 29, [2], 'le250')).toBe(0)
    expect(onlineFromState(48, 29, [2], 'le250')).toBeLessThan(1)
  }, 20000)

  it('allows the fourth lock at the exact feasibility boundary and reports pre-lock certainty', () => {
    // At rank 49, a = 31 needs (361 - 245 + 31)/3 = 49 slots, which fits.
    expect(lockNowCount(49, 31, [2], 'le250')).toBe(1)
    expect(onlineFromState(49, 31, [2], 'le250')).toBe(1)

    // At rank 48, a = 23 sits on the exact 8*48 - 361 = 23 boundary.
    expect(lockNowCount(48, 23, [2], 'le250')).toBe(1)
    expect(onlineFromState(48, 23, [2], 'le250')).toBe(1)
  }, 20000)

  it('reports the pre-lock optimum at mid-climb states where locking now beats waiting', () => {
    // At rank 47 with a = 30 and four windowed targets, locking three now leaves [2] and strictly beats waiting.
    expect(lockNowCount(47, 30, [2, 2, 2, 2], 'le250')).toBe(3)
    expect(onlineFromState(47, 30, [2, 2, 2, 2], 'le250')).toBeCloseTo(onlineFromState(47, 30, [2], 'le250'), 12)
    expect(onlineFromState(47, 30, [2, 2, 2, 2], 'le250')).toBeCloseTo(0.325806, 5)
  }, 20000)

  it('never locks before rank 42 under the slot-aware optimum', () => {
    expect(lockNowCount(40, 0, [2, 2, 2, 2], 'le250')).toBe(0)
    expect(lockNowCount(41, 0, [2, 2, 2, 2], 'le250')).toBe(0)
    expect(lockNowCount(42, 0, [0, 0, 0, 2], 'le250')).toBe(1)
  }, 20000)
})
