import { describe, expect, test } from 'bun:test';
import {
  LADDER,
  degreeForVelocity,
  intervalFor,
  noteForSemitone,
  semitoneToFrequency,
  urgencyFor,
} from './scale';

describe('degreeForVelocity', () => {
  test('stays on the tonic for a flat trend', () => {
    expect(degreeForVelocity(0)).toBe(0);
    expect(degreeForVelocity(0.11)).toBe(0);
    expect(degreeForVelocity(-0.11)).toBe(0);
  });

  test('mirrors direction and grows with speed', () => {
    const slowFall = degreeForVelocity(-0.5);
    const fastFall = degreeForVelocity(-2.5);
    expect(slowFall).toBeLessThan(0);
    expect(fastFall).toBeLessThan(slowFall);
    expect(degreeForVelocity(0.5)).toBe(-slowFall);
    expect(degreeForVelocity(2.5)).toBe(-fastFall);
  });

  test('caps at the top of the ladder', () => {
    expect(degreeForVelocity(3.7)).toBe(LADDER[8]);
    expect(degreeForVelocity(12)).toBe(LADDER[8]);
    expect(degreeForVelocity(-12)).toBe(-LADDER[8]);
  });
});

describe('intervalFor', () => {
  test('urgency tightens the pulse', () => {
    expect(intervalFor(0, 0.55)).toBeGreaterThan(intervalFor(0.5, 0.55));
    expect(intervalFor(0.5, 0.55)).toBeGreaterThan(intervalFor(1, 0.55));
  });

  test('density shortens the gap without touching the mapping', () => {
    expect(intervalFor(0.6, 1)).toBeLessThan(intervalFor(0.6, 0));
    expect(intervalFor(0, 0.55)).toBeCloseTo(1.3015, 3);
  });
});

describe('urgencyFor', () => {
  test('is zero for steady, in-range glucose', () => {
    expect(urgencyFor(110, 0, 70, 180)).toBe(0);
  });

  test('rises out of range even without a slope', () => {
    expect(urgencyFor(60, 0, 70, 180)).toBeGreaterThan(0.3);
    expect(urgencyFor(200, 0, 70, 180)).toBeGreaterThan(0.3);
  });

  test('rises with the speed of the trend', () => {
    expect(urgencyFor(110, -2, 70, 180)).toBeCloseTo(0.6, 5);
    expect(urgencyFor(110, -4, 70, 180)).toBeCloseTo(0.75, 5);
  });
});

describe('frequency mapping', () => {
  test('A3 is the tonic and an octave doubles it', () => {
    expect(semitoneToFrequency(0)).toBe(220);
    expect(semitoneToFrequency(12)).toBeCloseTo(440, 6);
    expect(semitoneToFrequency(7)).toBeCloseTo(329.628, 3);
  });

  test('names the note and its octave', () => {
    expect(noteForSemitone(0)).toEqual({ name: 'A3', octave: 3, frequency: 220 });
    expect(noteForSemitone(7).name).toBe('E4');
    expect(noteForSemitone(12).name).toBe('A4');
    expect(noteForSemitone(-7).name).toBe('D3');
    expect(noteForSemitone(-12).name).toBe('A2');
  });
});
