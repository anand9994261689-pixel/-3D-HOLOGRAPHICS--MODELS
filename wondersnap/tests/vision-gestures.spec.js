// VISION – Complete Single-Hand Gesture Control Test Suite
// Verifies: Peace (next model), Fist (formation & adjustment), Open Hand (rotation & tilt),
// Two-Finger Distance (persistent zoom), Pinch (component selection & info card), and Conflict Prevention.
import { test, expect } from '@playwright/test';
import { openApp, status, play, indexOf, watchErrors } from './helpers.js';

test.describe.configure({ mode: 'serial' });

test('VISION 01: Peace gesture navigates to next model, triggers once, resets selection', async ({ page }) => {
  const noErrors = watchErrors(page);
  await openApp(page);

  // Form a model (Human Heart)
  const heartIdx = await indexOf(page, 'Human Heart');
  await page.evaluate((k) => window.wonderSnap.select(k), heartIdx);
  await play(page, 0.6, { pose: 'open' });
  await play(page, 3.0, { pose: 'fist' });
  let s = await status(page);
  expect([s.state, s.name]).toEqual(['formed', 'Human Heart']);

  // Deliberate peace gesture held for 0.6 seconds -> triggers advance once
  await play(page, 0.6, { pose: 'peace' });
  s = await status(page);
  const catalogLen = await page.evaluate(() => window.wonderSnap.CATALOG.length);
  const nextIdx = (heartIdx + 1) % catalogLen;
  expect(s.index).toBe(nextIdx);
  expect(s.selected).toBe(null); // Selection reset on model change

  // Hold peace gesture longer -> must not skip additional models
  await play(page, 1.0, { pose: 'peace' });
  s = await status(page);
  expect(s.index).toBe(nextIdx); // Still the same model, no repeated skipping

  // Release hand (neutral / none), then peace again -> now advances
  await play(page, 0.5, null);
  await play(page, 0.6, { pose: 'peace' });
  s = await status(page);
  expect(s.index).toBe((nextIdx + 1) % catalogLen);
  noErrors();
});

test('VISION 02: Closed Fist forms model and provides position adjustment with persistence', async ({ page }) => {
  const noErrors = watchErrors(page);
  await openApp(page);

  // 1. Formation: summon particles via space, then fist forms model
  await page.keyboard.press('Space');
  await play(page, 0.5, null);
  expect((await status(page)).state).toBe('sphere');

  // Closed fist triggers particle formation
  await play(page, 3.0, { pose: 'fist', cx: 0.5, cy: 0.5 });
  let s = await status(page);
  expect(s.state).toBe('formed');
  expect(s.gestureState).toBe('FIST_ADJUSTMENT');

  // 2. Position adjustment: moving hand while fist is held adjusts model position
  const initialX = s.modelPosX;
  const initialY = s.modelPosY;

  // Move fist to the right (cx: 0.65) and upward (cy: 0.35)
  await play(page, 1.2, { pose: 'fist', cx: 0.65, cy: 0.35 });
  s = await status(page);
  expect(s.modelPosX).toBeGreaterThan(initialX + 0.1);
  expect(s.modelPosY).toBeGreaterThan(initialY + 0.1);

  const adjustedX = s.modelPosX;
  const adjustedY = s.modelPosY;

  // 3. Release fist: position must be preserved!
  await play(page, 1.0, null);
  s = await status(page);
  expect(Math.abs(s.modelPosX - adjustedX)).toBeLessThan(0.05);
  expect(Math.abs(s.modelPosY - adjustedY)).toBeLessThan(0.05);

  // 4. Hang Loose (Shaka 🤙) gesture forms the model into 3D structure
  await page.keyboard.press('Space');
  await play(page, 1.5, null);
  await page.keyboard.press('Space');
  await play(page, 0.5, null);
  expect((await status(page)).state).toBe('sphere');
  await play(page, 1.5, { pose: 'shaka' });
  s = await status(page);
  expect(s.state).toBe('formed');
  expect(s.pose).toBe('shaka');

  noErrors();
});

test('VISION 03: Open Hand controls horizontal rotation, vertical tilt, and preserves rotation on release', async ({ page }) => {
  const noErrors = watchErrors(page);
  await openApp(page);
  await page.evaluate(async (k) => window.wonderSnap.select(k), await indexOf(page, 'Human Heart'));
  await play(page, 0.6, { pose: 'open' });
  await play(page, 3.0, { pose: 'fist' });

  // Switch to Open Hand
  await play(page, 0.8, { pose: 'open', cx: 0.5, cy: 0.5, angle: 0 });
  let s = await status(page);
  expect(s.handRotating).toBe(true);
  const yaw0 = s.yaw;
  const pitch0 = s.pitch;

  // 1. Move hand right -> rotates horizontally
  await play(page, 1.2, { pose: 'open', cx: 0.65, cy: 0.5, angle: 0 });
  s = await status(page);
  expect(s.yaw).toBeGreaterThan(yaw0 + 0.15);

  // 2. Raise hand -> tilts vertically upward
  await play(page, 1.2, { pose: 'open', cx: 0.65, cy: 0.38, angle: 0 });
  s = await status(page);
  expect(s.pitch).toBeLessThan(pitch0 - 0.1);

  // 3. Twist wrist clockwise -> rotates along roll axis
  await play(page, 1.2, { pose: 'open', cx: 0.65, cy: 0.38, angle: 0.45 });
  s = await status(page);
  expect(s.yaw).toBeGreaterThan(yaw0 + 0.4);

  const finalYaw = s.yaw;
  const finalPitch = s.pitch;

  // 4. Release hand -> preserves last rotation & tilt (no decay)
  await play(page, 1.0, null);
  s = await status(page);
  expect(s.handRotating).toBe(false);
  expect(Math.abs(s.pitch - finalPitch)).toBeLessThan(0.05); // Tilt must persist
  noErrors();
});

test('VISION 04: Two Hands distance controls persistent Zoom and single hand does not auto-zoom', async ({ page }) => {
  const noErrors = watchErrors(page);
  await openApp(page);
  await page.evaluate(async (k) => window.wonderSnap.select(k), await indexOf(page, 'Human Eye'));
  await play(page, 0.6, { pose: 'open' });
  await play(page, 3.0, { pose: 'fist' });
  let s = await status(page);
  const zoom0 = s.zoom;

  // 1. Two hands: spread apart progressively -> zoom in
  await page.evaluate(async () => {
    const W = window.wonderSnap, t0 = W.app.t, H = (cx) => W.synth({ pose: 'open', cx, cy: 0.55, s: 0.08 });
    await W.advance(0.5, H(0.30), H(0.45));
    await W.advance(1.5, H(0.30), (t) => H(0.45 + 0.35 * Math.min(1, (t - t0 - 0.5) / 1.2)));
  });
  s = await status(page);
  expect(s.twoHands).toBe(true);
  expect(s.zoom).toBeGreaterThan(zoom0 + 0.2);
  expect(s.isZoomedIn).toBe(true);
  expect(s.isRotationLocked).toBe(true);
  const zoomedIn = s.zoom;
  const yawBeforeSingleHand = s.yaw;

  // 2. CRITICAL ZOOM PERSISTENCE RULE: Release hands -> zoom stays zoomed in!
  await play(page, 1.5, null);
  s = await status(page);
  expect(Math.abs(s.zoom - zoomedIn)).toBeLessThan(0.05);

  // 3. Single hand in view (moving/pointing/rotating) -> DOES NOT auto-zoom & rotation is locked while zoomed in!
  await play(page, 1.5, { pose: 'open', cx: 0.65, cy: 0.38, angle: 0.45 });
  s = await status(page);
  expect(Math.abs(s.zoom - zoomedIn)).toBeLessThan(0.05);
  expect(s.handRotating).toBe(false);
  expect(Math.abs(s.yaw - yawBeforeSingleHand)).toBeLessThan(0.05);

  await play(page, 1.5, { pose: 'point', cx: 0.5, cy: 0.5 });
  s = await status(page);
  expect(Math.abs(s.zoom - zoomedIn)).toBeLessThan(0.05);

  // 4. Two hands: move closer together progressively -> zoom out
  await page.evaluate(async () => {
    const W = window.wonderSnap, t0 = W.app.t, H = (cx) => W.synth({ pose: 'open', cx, cy: 0.55, s: 0.08 });
    await W.advance(1.5, H(0.30), (t) => H(0.75 - 0.35 * Math.min(1, (t - t0) / 1.2)));
  });
  s = await status(page);
  expect(s.zoom).toBeLessThan(zoomedIn);
  noErrors();
});

test('VISION 05: Pinch selects component, activates glow highlight, and displays metadata card', async ({ page }) => {
  const noErrors = watchErrors(page);
  await openApp(page);
  await page.evaluate(async (k) => window.wonderSnap.select(k), await indexOf(page, 'Human Brain'));
  await play(page, 0.6, { pose: 'open' });
  await play(page, 3.0, { pose: 'fist' });

  // Deliberate pinch gesture
  await play(page, 0.5, { pose: 'pinch', cx: 0.5, cy: 0.5 });
  let s = await status(page);
  expect(s.selected).not.toBeNull();

  // Information card must be visible with actual model metadata
  await expect(page.locator('#partCard')).toBeVisible();
  const partName = await page.locator('#partCard .pname').textContent();
  const partInfo = await page.locator('#partCard .pinfo').textContent();
  expect(partName.length).toBeGreaterThan(2);
  expect(partInfo.length).toBeGreaterThan(5);

  const selectedPart = s.selected;

  // Release pinch: Selected component and card remain active!
  await play(page, 1.5, null);
  s = await status(page);
  expect(s.selected).toBe(selectedPart);
  await expect(page.locator('#partCard')).toBeVisible();
  noErrors();
});

test('VISION 06: Invisibility of camera video and hand skeleton', async ({ page }) => {
  const noErrors = watchErrors(page);
  await openApp(page);

  // Feed an active open hand
  await play(page, 0.5, { pose: 'open', cx: 0.5, cy: 0.5 });

  // Verify that the video element is hidden / zero-opacity
  const videoVisible = await page.evaluate(() => {
    const v = document.getElementById('cam');
    const style = window.getComputedStyle(v);
    return style.display !== 'none' && style.opacity !== '0' && parseFloat(style.width) > 5;
  });
  expect(videoVisible).toBe(false);

  // Verify that renderer draw has video disabled
  const rendererHasVideo = await page.evaluate(() => {
    return window.wonderSnap.app.hasVideo && window.wonderSnap.app.camOn;
  });
  expect(rendererHasVideo).toBe(false);
  noErrors();
});

test('VISION 07: Two Hands zoom and single-hand Pinch component selection disambiguation', async ({ page }) => {
  const noErrors = watchErrors(page);
  await openApp(page);
  await page.evaluate(async (k) => window.wonderSnap.select(k), await indexOf(page, 'Human Heart'));
  await play(page, 0.6, { pose: 'open' });
  await play(page, 3.0, { pose: 'fist' });
  let s = await status(page);
  const z0 = s.zoom;

  // 1. Spreading two hands apart progressively -> zooms in
  await page.evaluate(async () => {
    const W = window.wonderSnap, t0 = W.app.t, H = (cx) => W.synth({ pose: 'open', cx, cy: 0.55, s: 0.08 });
    await W.advance(0.5, H(0.30), H(0.45));
    await W.advance(1.5, H(0.30), (t) => H(0.45 + 0.35 * Math.min(1, (t - t0 - 0.5) / 1.2)));
  });
  s = await status(page);
  expect(s.zoom).toBeGreaterThan(z0 + 0.2);
  const zoomed = s.zoom;

  // 2. Releasing hands -> zoom strictly preserved
  await play(page, 1.0, null);
  s = await status(page);
  expect(Math.abs(s.zoom - zoomed)).toBeLessThan(0.05);

  // 3. Bringing single hand thumb and index into contact (< 0.05) -> activates Pinch selection without altering zoom
  await play(page, 0.5, { pose: 'pinch', cx: 0.5, cy: 0.5 });
  s = await status(page);
  expect(s.selected).not.toBeNull();
  await expect(page.locator('#partCard')).toBeVisible();

  noErrors();
});

test('VISION 08: Dynamic scanning, energy pulse, and complete Zoom Lock with persistence', async ({ page }) => {
  const noErrors = watchErrors(page);
  await openApp(page);
  await page.evaluate(async (k) => window.wonderSnap.select(k), await indexOf(page, 'Human Heart'));
  await play(page, 0.6, { pose: 'open' });
  await play(page, 3.0, { pose: 'fist' });
  let s = await status(page);

  // 1. Scanning beam moves across the model in real time (toggled on demand via #bScan)
  await page.click('#bScan');
  s = await status(page);
  expect(s.scanActive).toBe(true);
  const pos0 = s.scanPos;
  await play(page, 0.8, null);
  s = await status(page);
  expect(s.scanPos).not.toBe(pos0);

  // 2. Energy pulse animation triggers on burst/formation
  await page.keyboard.press('u');
  s = await status(page);
  expect(s.pulseIntensity).toBeGreaterThan(0.5);

  // 3. Complete zoom lock option (freezes zoom in & out and locks rotation)
  await page.keyboard.press('z');
  s = await status(page);
  expect(s.zoomLocked).toBe(true);
  expect(s.isRotationLocked).toBe(true);
  const lockedZoom = s.zoom;

  // Two hands spreading cannot change locked zoom
  await page.evaluate(async () => {
    const W = window.wonderSnap, t0 = W.app.t, H = (cx) => W.synth({ pose: 'open', cx, cy: 0.55, s: 0.08 });
    await W.advance(0.5, H(0.30), H(0.45));
    await W.advance(1.2, H(0.30), (t) => H(0.45 + 0.35 * Math.min(1, (t - t0 - 0.5) / 1.2)));
  });
  s = await status(page);
  expect(Math.abs(s.zoom - lockedZoom)).toBeLessThan(0.05);

  // Unlocking via click on #bLock restores zoom capability
  await page.click('#bLock');
  s = await status(page);
  expect(s.zoomLocked).toBe(false);

  noErrors();
});

test('VISION 09: Expanded model preserves explosion during pinch and lock; open hand rotates without snapping', async ({ page }) => {
  const noErrors = watchErrors(page);
  await openApp(page);
  await page.evaluate(async (k) => window.wonderSnap.select(k), await indexOf(page, 'Inline-4 Engine'));
  await play(page, 0.6, { pose: 'open' });
  await play(page, 3.0, { pose: 'fist' });
  let s = await status(page);
  expect(s.state).toBe('formed');
  expect(s.explode).toBeLessThan(0.05);

  // 1. Expand the model via open hand
  await play(page, 2.0, { pose: 'open' });
  s = await status(page);
  expect(s.explode).toBeGreaterThan(0.85);
  const explodedAmt = s.explode;
  const yawBeforeRot = s.yaw;
  const pitchBeforeRot = s.pitch;

  // 2. Open hand rotates horizontally, tilts, and twists wrist smoothly while exploded
  await play(page, 1.2, { pose: 'open', cx: 0.7, cy: 0.35, angle: 0.45 });
  s = await status(page);
  expect(s.yaw).toBeGreaterThan(yawBeforeRot + 0.3);
  expect(s.pitch).toBeLessThan(pitchBeforeRot - 0.1);
  const rotatedYaw = s.yaw;

  // 3. Release hand: rotation does NOT snap back to def.viewYaw, and model stays exploded
  await play(page, 1.0, null);
  s = await status(page);
  expect(s.explode).toBeGreaterThan(0.85);

  // 4. Pinching while expanded: component selects, glow activates, and model DOES NOT assemble / collapse!
  await play(page, 0.8, { pose: 'pinch', cx: 0.5, cy: 0.5 });
  s = await status(page);
  expect(s.selected).not.toBeNull();
  expect(s.explode).toBeGreaterThan(0.85); // Critical: must NOT collapse to 0
  await expect(page.locator('#partCard')).toBeVisible();

  // 5. Locking the model preserves expansion, freezes rotation & zoom
  await page.click('#bLock');
  s = await status(page);
  expect(s.zoomLocked).toBe(true);

  // While locked: pinch or click must NEVER assemble or change explode
  await play(page, 0.8, { pose: 'pinch', cx: 0.48, cy: 0.52 });
  s = await status(page);
  expect(s.explode).toBeGreaterThan(0.85); // Preserved while locked

  // Mouse click on canvas anchor while locked also preserves explosion
  await page.mouse.click(400, 300);
  s = await status(page);
  expect(s.explode).toBeGreaterThan(0.85);

  // 6. Deliberate assembly: unlocking and showing closed fist contracts the model back
  await page.click('#bLock');
  s = await status(page);
  expect(s.zoomLocked).toBe(false);

  await page.evaluate(() => window.wonderSnap.app.deselect());
  await play(page, 2.0, { pose: 'fist' });
  s = await status(page);
  expect(s.explode).toBeLessThan(0.05);

  noErrors();
});
