import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSoundRecipe,
  computeSpatialPan,
  isSpatialSoundEnabled,
  playSpatialSound,
  resolveElementSoundKind,
  setSpatialSoundEnabled,
  type SpatialSoundKind,
} from './spatialSound';

test('computeSpatialPan maps horizontal coordinates cleanly into [-0.55, +0.55]', () => {
  assert.equal(computeSpatialPan(0, 1000), -0.55);
  assert.equal(computeSpatialPan(500, 1000), 0);
  assert.equal(computeSpatialPan(1000, 1000), 0.55);
  assert.equal(computeSpatialPan(250, 1000), -0.275);
  assert.equal(computeSpatialPan(750, 1000), 0.275);

  // Out-of-bounds clamping and safe fallback on missing/invalid inputs
  assert.equal(computeSpatialPan(-200, 1000), -0.55);
  assert.equal(computeSpatialPan(1800, 1000), 0.55);
  assert.equal(computeSpatialPan(undefined, 1000), 0);
  assert.equal(computeSpatialPan(500, 0), 0);
  assert.equal(computeSpatialPan(Number.NaN, 1000), 0);
});

test('resolveElementSoundKind classifies tabs, FABs, toggles, explicit data-sound, and muted controls', () => {
  assert.equal(resolveElementSoundKind({ dataSound: 'none', role: 'tab' }), null);
  assert.equal(resolveElementSoundKind({ dataSound: 'pop' }), 'pop');
  assert.equal(resolveElementSoundKind({ dataSound: 'close' }), 'close');
  assert.equal(resolveElementSoundKind({ isFab: true }), 'pop');
  assert.equal(resolveElementSoundKind({ role: 'tab' }), 'tab');
  assert.equal(resolveElementSoundKind({ hasAriaPressed: true }), 'toggle');
  assert.equal(resolveElementSoundKind({}), 'click');
});

test('buildSoundRecipe produces refined, bounded Apple spatial audio envelopes for all 5 kinds', () => {
  const kinds: SpatialSoundKind[] = ['click', 'pop', 'tab', 'toggle', 'close'];

  for (const kind of kinds) {
    const recipe = buildSoundRecipe(kind, { clientX: 800, viewportWidth: 1000 });
    assert.equal(recipe.kind, kind);
    assert.ok(recipe.pan > 0 && recipe.pan <= 0.55);
    assert.ok(recipe.masterGain > 0 && recipe.masterGain <= 0.25);
    assert.ok(recipe.primaryFreqStart >= 150 && recipe.primaryFreqStart <= 3000);
    assert.ok(recipe.primaryFreqEnd >= 150 && recipe.primaryFreqEnd <= 3000);
    assert.ok(recipe.primaryDurationSec > 0 && recipe.primaryDurationSec <= 0.08);
  }

  // Pop rises in pitch; close descends in pitch
  const pop = buildSoundRecipe('pop');
  assert.ok(pop.primaryFreqEnd > pop.primaryFreqStart);
  const close = buildSoundRecipe('close');
  assert.ok(close.primaryFreqEnd < close.primaryFreqStart);

  // Positive toggle is brighter than negative toggle
  const toggleOn = buildSoundRecipe('toggle', { positive: true });
  const toggleOff = buildSoundRecipe('toggle', { positive: false });
  assert.ok(toggleOn.primaryFreqStart > toggleOff.primaryFreqStart);
});

test('playSpatialSound respects mute state and allows forcePlay confirmation pop', () => {
  setSpatialSoundEnabled(false);
  assert.equal(isSpatialSoundEnabled(), false);
  assert.equal(playSpatialSound('click', { clientX: 100, viewportWidth: 400 }), null);

  const forced = playSpatialSound('pop', { clientX: 350, viewportWidth: 400 }, true);
  assert.ok(forced);
  assert.equal(forced.kind, 'pop');
  assert.ok(forced.pan > 0);

  setSpatialSoundEnabled(true);
  assert.equal(isSpatialSoundEnabled(), true);
});
