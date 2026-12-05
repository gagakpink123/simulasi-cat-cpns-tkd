import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseStoredTheme,
  resolveInitialTheme,
  toggleThemeMode,
} from './theme.ts';

describe('theme utilities', () => {
  it('parses valid stored themes and rejects invalid values', () => {
    assert.equal(parseStoredTheme('light'), 'light');
    assert.equal(parseStoredTheme('dark'), 'dark');
    assert.equal(parseStoredTheme('sepia'), null);
    assert.equal(parseStoredTheme(null), null);
    assert.equal(parseStoredTheme(undefined), null);
  });

  it('prefers explicit stored theme over system preference', () => {
    assert.equal(resolveInitialTheme('light', true), 'light');
    assert.equal(resolveInitialTheme('dark', false), 'dark');
  });

  it('falls back to system preference when no valid stored theme exists', () => {
    assert.equal(resolveInitialTheme(null, true), 'dark');
    assert.equal(resolveInitialTheme(null, false), 'light');
    assert.equal(resolveInitialTheme('invalid', true), 'dark');
  });

  it('toggles cleanly between light and dark', () => {
    assert.equal(toggleThemeMode('light'), 'dark');
    assert.equal(toggleThemeMode('dark'), 'light');
  });
});
