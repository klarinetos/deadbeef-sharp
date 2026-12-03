import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, sanitizeSettings, startProblem, stepSprint } from '../src/quiz/settings';
import { formatClock, formatCountdown, formatDuration, formatLimit } from '../src/quiz/timer';

describe('timer formatting', () => {
  it('shows a running clock in minutes and whole seconds', () => {
    expect(formatClock(0)).toBe('0:00');
    expect(formatClock(9_999)).toBe('0:09');
    expect(formatClock(65_000)).toBe('1:05');
    expect(formatClock(-500)).toBe('0:00');
  });

  it('rounds a countdown up, so it only reads 0:00 when time is up', () => {
    expect(formatCountdown(60_000)).toBe('1:00');
    expect(formatCountdown(59_100)).toBe('1:00');
    expect(formatCountdown(100)).toBe('0:01');
    expect(formatCountdown(0)).toBe('0:00');
    expect(formatCountdown(-300)).toBe('0:00');
  });

  it('shows a final time to a tenth of a second', () => {
    expect(formatDuration(42_340)).toBe('42.3 s');
    expect(formatDuration(65_300)).toBe('1:05.3');
    expect(formatDuration(0)).toBe('0.0 s');
  });

  it('labels sprint time limits', () => {
    expect(formatLimit(30)).toBe('30 s');
    expect(formatLimit(60)).toBe('1 min');
    expect(formatLimit(300)).toBe('5 min');
    expect(formatLimit(90)).toBe('1 min 30 s');
  });
});

describe('game mode settings', () => {
  it('defaults to classic with a one-minute sprint', () => {
    expect(DEFAULT_SETTINGS.gameMode).toBe('classic');
    expect(DEFAULT_SETTINGS.sprintSeconds).toBe(60);
    expect(sanitizeSettings({ gameMode: 'marathon', sprintSeconds: 45 })).toMatchObject({
      gameMode: 'classic',
      sprintSeconds: 60,
    });
    expect(sanitizeSettings({ gameMode: 'sprint', sprintSeconds: 90 })).toMatchObject({
      gameMode: 'sprint',
      sprintSeconds: 90,
    });
    for (const sprintSeconds of [-30, 630, 'sixty']) {
      expect(sanitizeSettings({ sprintSeconds }).sprintSeconds).toBe(60);
    }
  });

  it('steps the time limit by 30 s or a minute, from 0 to 10 minutes', () => {
    expect(stepSprint(60, 30)).toBe(90);
    expect(stepSprint(570, 60)).toBe(600);
    expect(stepSprint(600, 30)).toBe(600);
    expect(stepSprint(30, -60)).toBe(0);
    expect(stepSprint(0, -30)).toBe(0);
  });

  it('gives a sprint 1 to 5 lives, 3 by default', () => {
    expect(DEFAULT_SETTINGS.sprintLives).toBe(3);
    expect(sanitizeSettings({ sprintLives: 5 }).sprintLives).toBe(5);
    expect(sanitizeSettings({ sprintLives: 1 }).sprintLives).toBe(1);
    for (const sprintLives of [0, 6, 2.5, '4']) {
      expect(sanitizeSettings({ sprintLives }).sprintLives).toBe(3);
    }
  });

  it('blocks a sprint with no time', () => {
    const settings = sanitizeSettings({ modes: ['findNote'], gameMode: 'sprint' });
    expect(startProblem({ ...settings, sprintSeconds: 0 })).not.toBeNull();
    expect(startProblem({ ...settings, sprintSeconds: 30 })).toBeNull();
  });

  it('ignores the question count in a sprint', () => {
    const settings = sanitizeSettings({ modes: ['findNote'], count: 0 });
    expect(startProblem(settings)).not.toBeNull();
    expect(startProblem({ ...settings, gameMode: 'sprint' })).toBeNull();
  });
});
