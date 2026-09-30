import test from 'node:test';
import assert from 'node:assert/strict';
import { habitSucceeded, elapsedDays, weekStart } from '../src/utils.js';

test('only an explicit success counts, including legacy string habits', () => {
  for (const blank of [null, undefined, '']) {
    assert.equal(habitSucceeded({ avoid: true }, blank), false);
    assert.equal(habitSucceeded('Legacy habit', blank), false);
  }
  assert.equal(habitSucceeded({ avoid: true }, 'missed'), true);
  assert.equal(habitSucceeded({ avoid: true }, 'done'), false);
  assert.equal(habitSucceeded('Legacy habit', 'done'), true);
  assert.equal(habitSucceeded({ avoid: false }, 'missed'), false);
});

test('elapsed-day denominator handles current, past, future, leap months and year boundaries', () => {
  const now = new Date(2026, 0, 15, 12);
  assert.equal(elapsedDays(2026, 0, now), 15);
  assert.equal(elapsedDays(2025, 11, now), 31);
  assert.equal(elapsedDays(2026, 1, now), 0);
  assert.equal(elapsedDays(2027, 0, now), 0);
  assert.equal(elapsedDays(2024, 1, now), 29);
});

test('week starts at Monday midnight, including month/year boundaries', () => {
  for (const day of [new Date(2026, 0, 1, 19), new Date(2026, 0, 4, 23), new Date(2025, 11, 29, 12)]) {
    assert.equal(weekStart(day).getTime(), new Date(2025, 11, 29).getTime());
  }
});
