import test from 'node:test'
import assert from 'node:assert/strict'
import { classifyIntentScore, isHighIntentScore } from '../src/components/companies/intentScore.js'

test('classifies the documented intent score boundaries', () => {
  assert.equal(classifyIntentScore(0), 'Low')
  assert.equal(classifyIntentScore(39), 'Low')
  assert.equal(classifyIntentScore(40), 'Medium')
  assert.equal(classifyIntentScore(69), 'Medium')
  assert.equal(classifyIntentScore(70), 'High')
  assert.equal(classifyIntentScore(100), 'High')
})

test('does not classify missing or invalid scores', () => {
  for (const score of [undefined, null, NaN, Infinity, -1, 101, '70']) {
    assert.equal(classifyIntentScore(score), null)
    assert.equal(isHighIntentScore(score), false)
  }
})

test('recognizes only scores in the confirmed High band', () => {
  assert.equal(isHighIntentScore(69), false)
  assert.equal(isHighIntentScore(70), true)
  assert.equal(isHighIntentScore(100), true)
})
