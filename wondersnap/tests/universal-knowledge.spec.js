// VISION — Universal 3D Holographic Knowledge Platform Test Suite
// Verifies: 20-Sector Taxonomy, Natural Search, 7 Visualization Modes, Anatomical Metadata, GLB Pipeline, and Simulations.

import { test, expect } from '@playwright/test';
import { openApp, shot, status, play, indexOf, watchErrors } from './helpers.js';
import { searchKnowledge, SECTORS } from '../src/taxonomy/registry.js';
import { ANATOMICAL_SYSTEMS, ANATOMICAL_RECORDS } from '../src/taxonomy/anatomy_registry.js';
import { GLTFImporter } from '../src/importer/gltf.js';
import { animationManager } from '../src/animation/manager.js';

test.describe.configure({ mode: 'serial' });

test('UK1 - Universal Taxonomy & 20-Sector Knowledge Search', async ({ page }) => {
  const noErrors = watchErrors(page);
  await openApp(page);

  // Assert 20 sectors exist in taxonomy registry
  expect(SECTORS.length).toBe(20);

  // Search for space, anatomy, engines, pyramids
  const spaceHits = searchKnowledge('Space');
  expect(spaceHits.length).toBeGreaterThan(0);
  const heartHits = searchKnowledge('Heart');
  expect(heartHits.some((h) => h.name.includes('Heart'))).toBe(true);
  const pyramidHits = searchKnowledge('Pyramid');
  expect(pyramidHits.some((h) => h.name.includes('Pyramid'))).toBe(true);

  // UI Search input interaction
  const searchInput = page.locator('#modelSearch');
  await expect(searchInput).toBeVisible();
  await searchInput.fill('Heart');
  await page.evaluate(() => window.wonderSnap.app.filterBySearch('Heart'));
  const visibleChips = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('.chip')).filter((c) => !c.hidden).map((c) => c.textContent.trim());
  });
  expect(visibleChips.some((c) => c.includes('Heart'))).toBe(true);

  // Clear search to restore default view
  await searchInput.fill('');
  await page.evaluate(() => window.wonderSnap.app.filterBySearch(''));
  noErrors();
});

test('UK2 - Mode Switcher: Hybrid, Realistic, Particles, Exploded, Cutaway', async ({ page }) => {
  const noErrors = watchErrors(page);
  await openApp(page);

  const switcher = page.locator('#modeSwitcher');
  await expect(switcher).toBeVisible();

  // Test mode switcher buttons
  await page.click('button[data-mode="particles"]');
  expect(await page.evaluate(() => window.wonderSnap.app.viewMode)).toBe('particles');

  await page.click('button[data-mode="realistic"]');
  expect(await page.evaluate(() => window.wonderSnap.app.viewMode)).toBe('realistic');

  await page.click('button[data-mode="hybrid"]');
  expect(await page.evaluate(() => window.wonderSnap.app.viewMode)).toBe('hybrid');

  await page.click('button[data-mode="exploded"]');
  expect(await page.evaluate(() => window.wonderSnap.app.viewMode)).toBe('exploded');
  expect(await page.evaluate(() => window.wonderSnap.app.manualExplode)).toBe(1);

  await page.click('button[data-mode="cutaway"]');
  expect(await page.evaluate(() => window.wonderSnap.app.viewMode)).toBe('cutaway');
  expect(await page.evaluate(() => window.wonderSnap.app.cut.on)).toBe(true);

  await page.click('button[data-mode="hologram"]');
  expect(await page.evaluate(() => window.wonderSnap.app.viewMode)).toBe('hologram');

  await page.click('button[data-mode="wireframe"]');
  expect(await page.evaluate(() => window.wonderSnap.app.viewMode)).toBe('wireframe');

  noErrors();
});

test('UK3 - Human Anatomy & Enhanced Part Card Metadata with Isolation', async ({ page }) => {
  const noErrors = watchErrors(page);
  await openApp(page);

  // Verify 13 anatomical systems are registered
  expect(ANATOMICAL_SYSTEMS.length).toBe(13);
  expect(ANATOMICAL_RECORDS.heart.latin).toBe('Cor humanum');
  expect(ANATOMICAL_RECORDS.brain.latin).toBe('Encephalon');

  // Select and form Human Heart
  const i = await indexOf(page, 'Human Heart');
  await page.evaluate((k) => window.wonderSnap.select(k), i);
  await play(page, 0.6, null);
  await page.keyboard.press('f');
  await play(page, 2.5, null);

  // Select part 0
  await page.evaluate(() => window.wonderSnap.app.selectPart(0));
  await play(page, 0.2, null);

  const card = page.locator('#partCard');
  await expect(card).toBeVisible();
  const badge = await page.locator('#partBadge').textContent();
  expect(badge).toBe('Anatomy');

  const ref = await page.locator('#partRef a').getAttribute('href');
  expect(ref).toBeTruthy();

  // Test Isolate button
  const isolateBtn = page.locator('#partIsolate');
  await expect(isolateBtn).toBeVisible();
  await isolateBtn.click();
  expect(await page.evaluate(() => window.wonderSnap.app.isolatedPart)).toBe(0);
  await isolateBtn.click();
  expect(await page.evaluate(() => window.wonderSnap.app.isolatedPart)).toBe(-1);

  noErrors();
});

test('UK4 - GLB/GLTF Parser & Surface Particle Conversion Pipeline', async () => {
  // Test synthetic GLB parser and converter
  const positions = new Float32Array([
    0, 0, 0,  1, 0, 0,  0, 1, 0,
    1, 0, 0,  1, 1, 0,  0, 1, 0
  ]);
  const normals = new Float32Array([
    0, 0, 1,  0, 0, 1,  0, 0, 1,
    0, 0, 1,  0, 0, 1,  0, 0, 1
  ]);
  const indices = new Uint32Array([0, 1, 2, 3, 4, 5]);
  const parsedModel = {
    components: [
      { id: 'part_0', name: 'Test Piston', positions, normals, indices, color: [0.2, 0.8, 1.0] }
    ]
  };

  const visionModel = GLTFImporter.convertToVisionModel(parsedModel, 5000, 'Test Mechanical Assembly');
  expect(visionModel.name).toBe('Test Mechanical Assembly');
  expect(visionModel.n).toBe(5000);
  expect(visionModel.target.length).toBe(15000);
  expect(visionModel.labels.length).toBe(1);
  expect(visionModel.labels[0].label).toBe('Test Piston');

  // Verify Mesh Data extraction
  const meshData = GLTFImporter.extractMeshData(parsedModel);
  expect(meshData.vertices.length).toBe(6 * 13);
  expect(meshData.indices.length).toBe(6);
});

test('UK5 - Real-Time Scientific & Mechanical Simulation Cycles', async () => {
  // Test Cardiac Cycle
  const heartState1 = animationManager.update(0.1, 'Human Heart');
  expect(heartState1.type).toBe('heart');
  expect(heartState1.overallScale).toBeGreaterThan(0.8);

  // Test Respiratory Cycle
  const lungState = animationManager.update(0.5, 'Lungs');
  expect(lungState.type).toBe('lungs');
  expect(lungState.overallScale).toBeGreaterThanOrEqual(1.0);

  // Test Engine Mechanical Cycle
  const engineState = animationManager.update(0.01, 'V8 Engine');
  expect(engineState.type).toBe('engine');
  expect(engineState.pistons.length).toBe(4);
});
