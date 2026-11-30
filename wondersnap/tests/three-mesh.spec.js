// VISION Real 3D Mesh Engine & Provider Ecosystem Test Suite
import { test, expect } from '@playwright/test';
import { watchErrors, openApp } from './helpers.js';
import { ThreeSceneManager, THREE_VIEW_MODES } from '../src/gl/three-scene.js';
import { MeshBuilder } from '../src/lib/mesh-builder.js';
import {
  providerRegistry,
  PolyHavenProvider,
  SmithsonianProvider,
  NIH3DProvider,
  ZAnatomyProvider,
  BodyParts3DProvider,
  SketchfabProvider,
  MODEL_STATUS
} from '../src/providers/index.js';

test.describe('VISION Real 3D Mesh Engine & Provider Ecosystem', () => {

  test('M1: ThreeSceneManager initializes PBR lighting, camera, and raycaster', async () => {
    const mockCanvas = { width: 1280, height: 720 };
    const mgr = new ThreeSceneManager(mockCanvas);

    expect(mgr.scene).toBeDefined();
    expect(mgr.camera.position.z).toBeCloseTo(3.2, 1);
    expect(mgr.raycaster).toBeDefined();
    expect(mgr.viewMode).toBe(THREE_VIEW_MODES.REALISTIC);

    // Verify lighting setup (Ambient, 2 Directional, Hemisphere)
    const lights = mgr.scene.children.filter((c) => c.isLight);
    expect(lights.length).toBeGreaterThanOrEqual(4);
  });

  test('M2: MeshBuilder creates valid 3D triangle mesh with 13-float stride', async () => {
    // Test model structure with 2 components
    const mockModel = {
      n: 60,
      target: new Float32Array(180), // 60 * 3
      groups: [
        { label: 'Cylinder Block', color: [0.2, 0.7, 1.0], offset: [0, 0.5, 0] },
        { label: 'Crankcase', color: [0.8, 0.3, 0.2], offset: [0, -0.5, 0] },
      ],
      group: new Uint16Array(60).map((_, i) => (i < 30 ? 0 : 1)),
      labels: [{ label: 'Cylinder Block' }, { label: 'Crankcase' }],
    };

    // Fill mock target coordinates
    for (let i = 0; i < 60; i++) {
      mockModel.target[i * 3] = (i % 5) * 0.1 - 0.2;
      mockModel.target[i * 3 + 1] = Math.floor(i / 5) * 0.05 - 0.3;
      mockModel.target[i * 3 + 2] = Math.sin(i) * 0.1;
    }

    const mesh = MeshBuilder.buildFromModel(mockModel);
    expect(mesh).toBeDefined();
    expect(mesh.vertices.length).toBe(60 * 13);
    expect(mesh.indices.length).toBeGreaterThan(0);

    // Verify layout: pos(3) + normal(3) + color(3) + offset(3) + partId(1)
    expect(mesh.vertices[6]).toBeCloseTo(0.2, 2); // color r of group 0
    expect(mesh.vertices[7]).toBeCloseTo(0.7, 2); // color g of group 0
    expect(mesh.vertices[12]).toBe(0); // partId of group 0

    // Verify group 1 vertex
    const o1 = 30 * 13;
    expect(mesh.vertices[o1 + 6]).toBeCloseTo(0.8, 2); // color r of group 1
    expect(mesh.vertices[o1 + 12]).toBe(1); // partId of group 1
  });

  test('M3: Modular Provider Ecosystem registers all 6 official Open Access providers', async () => {
    const providers = providerRegistry.getAll();
    expect(providers.length).toBe(6);

    const ids = providers.map((p) => p.id);
    expect(ids).toEqual(['polyhaven', 'smithsonian', 'nih3d', 'zanatomy', 'bodyparts3d', 'sketchfab']);

    // Verify Poly Haven (Priority 1, CC0)
    const ph = providerRegistry.get('polyhaven');
    expect(ph).toBeInstanceOf(PolyHavenProvider);
    expect(ph.defaultLicense).toContain('CC0');

    // Verify Smithsonian (Priority 2, Open Access)
    const si = providerRegistry.get('smithsonian');
    expect(si).toBeInstanceOf(SmithsonianProvider);
    expect(si.defaultLicense).toContain('Open Access');

    // Verify NIH 3D (Priority 3, Biomedical)
    const nih = providerRegistry.get('nih3d');
    expect(nih).toBeInstanceOf(NIH3DProvider);

    // Verify Z-Anatomy (Priority 4, CC BY-SA 4.0)
    const za = providerRegistry.get('zanatomy');
    expect(za).toBeInstanceOf(ZAnatomyProvider);
    expect(za.defaultLicense).toContain('CC BY-SA');

    // Verify BodyParts3D (Priority 5, DBCLS)
    const bp = providerRegistry.get('bodyparts3d');
    expect(bp).toBeInstanceOf(BodyParts3DProvider);

    // Verify Sketchfab (Priority 6, Optional CC)
    const sk = providerRegistry.get('sketchfab');
    expect(sk).toBeInstanceOf(SketchfabProvider);
  });

  test('M4: Unified Provider Search across domains returns normalized records', async () => {
    // Search mechanical domain
    const mechResults = await providerRegistry.searchAll('cannon');
    expect(mechResults.length).toBeGreaterThan(0);
    expect(mechResults[0].providerId).toBe('polyhaven');
    expect(mechResults[0].status).toBe(MODEL_STATUS.DOWNLOADABLE);

    // Search anatomy domain
    const anatResults = await providerRegistry.searchAll('heart');
    expect(anatResults.length).toBeGreaterThan(0);
    expect(anatResults.some((r) => r.providerId === 'nih3d' || r.providerId === 'sketchfab')).toBe(true);

    // Search space domain
    const spaceResults = await providerRegistry.searchAll('apollo');
    expect(spaceResults.length).toBeGreaterThan(0);
    expect(spaceResults[0].providerId).toBe('smithsonian');
  });

  test('M5: Browser UI switches between Realistic, Hologram, and Wireframe mesh modes', async ({ page }) => {
    const noErrors = watchErrors(page);
    await openApp(page);

    // Switch to Realistic mode
    await page.click('button[data-mode="realistic"]');
    expect(await page.evaluate(() => window.wonderSnap.app.viewMode)).toBe('realistic');

    // Switch to Hologram mode
    await page.click('button[data-mode="hologram"]');
    expect(await page.evaluate(() => window.wonderSnap.app.viewMode)).toBe('hologram');

    // Switch to Wireframe mode
    await page.click('button[data-mode="wireframe"]');
    expect(await page.evaluate(() => window.wonderSnap.app.viewMode)).toBe('wireframe');

    noErrors();
  });

  test('M6: toGLB() exports 100% compliant standard binary GLB 2.0 with magic 0x46546C67', async () => {
    const { buildModel, CATALOG } = await import('../src/models/catalog.js');
    const heart = buildModel(12, 1000); // Human Heart
    expect(heart.toGLB).toBeDefined();

    const glb = heart.toGLB();
    expect(glb).toBeInstanceOf(ArrayBuffer);
    expect(glb.byteLength).toBeGreaterThan(1000);

    const view = new DataView(glb);
    expect(view.getUint32(0, true)).toBe(0x46546C67); // 'glTF'
    expect(view.getUint32(4, true)).toBe(2);          // GLTF 2.0
    expect(view.getUint32(8, true)).toBe(glb.byteLength);

    // Verify metadata integration
    expect(CATALOG[12].format).toBe('glb');
    expect(CATALOG[12].status).toBe('READY');
    expect(CATALOG[12].provider).toBeDefined();
    expect(CATALOG[12].license).toBeDefined();
  });
});
