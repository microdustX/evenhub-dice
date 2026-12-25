import test from 'node:test'
import assert from 'node:assert/strict'
import { rollDie } from '../src/dice.ts'
test('supports conventional dice and stays in bounds', () => {
  for (const sides of [4, 6, 8, 10, 12, 20, 100])
    for (let i = 0; i < 250; i++) {
      const n = rollDie(sides)
      assert.ok(n >= 1 && n <= sides && Number.isInteger(n))
    }
})
test('rejects the biased tail and returns a valid result', () => {
  const samples = [4294967295, 5]
  assert.equal(rollDie(6, () => samples.shift()), 6)
  assert.equal(samples.length, 0)
})
test('invalid die sizes throw', () => {
  for (const x of [0, 1, 101, 3.5, NaN]) assert.throws(() => rollDie(x), RangeError)
})
