// Tests for VISION Free Asset Sources, Provider Cost Policy & Fallback System
import { test, expect } from '@playwright/test';
import { openApp, status, play, watchErrors } from './helpers.js';
import { PROVIDER_CONFIG, PROVIDER_FALLBACK_CHAINS } from '../src/providers/config.js';
import { AssetProviderManager } from '../src/providers/manager.js';

test.describe('VISION Free Asset Sources, API Costs & Provider Strategy', () => {
  test('P1: Provider configuration integrity & Zero-Cost Policy validation', () => {
    // 1. Verify all 6 priority tiers are configured
    const keys = Object.keys(PROVIDER_CONFIG);
    expect(keys).toEqual(['polyhaven', 'smithsonian', 'nih3d', 'zanatomy', 'bodyparts3d', 'sketchfab']);

    // 2. Priority 1 — Poly Haven: Free, CC0, Keyless, no paid subscription
    const poly = PROVIDER_CONFIG.polyhaven;
    expect(poly.priority).toBe(1);
    expect(poly.apiCost).toBe('Free ($0)');
    expect(poly.downloadCost).toBe('Free ($0)');
    expect(poly.defaultLicense).toContain('CC0');
    expect(poly.apiKeyRequired).toBe(false);
    expect(poly.paidSubscriptionRequired).toBe(false);
    expect(poly.commercialUse).toBe(true);

    // 3. Priority 2 — Smithsonian 3D: Free, Open Access / CC0
    const si = PROVIDER_CONFIG.smithsonian;
    expect(si.priority).toBe(2);
    expect(si.apiCost).toBe('Free ($0)');
    expect(si.downloadCost).toBe('Free ($0)');
    expect(si.defaultLicense).toContain('Open Access');
    expect(si.paidSubscriptionRequired).toBe(false);
    expect(si.commercialUse).toBe(true);

    // 4. Priority 3 — NIH 3D: Free, Public Domain / CC0
    const nih = PROVIDER_CONFIG.nih3d;
    expect(nih.priority).toBe(3);
    expect(nih.apiCost).toBe('Free ($0)');
    expect(nih.downloadCost).toBe('Free ($0)');
    expect(nih.paidSubscriptionRequired).toBe(false);

    // 5. Priority 4 — Z-Anatomy: Free, CC BY-SA
    const za = PROVIDER_CONFIG.zanatomy;
    expect(za.priority).toBe(4);
    expect(za.apiCost).toBe('Free ($0)');
    expect(za.downloadCost).toBe('Free ($0)');
    expect(za.defaultLicense).toContain('CC BY-SA');

    // 6. Priority 5 — BodyParts3D: Free, CC BY-SA
    const bp = PROVIDER_CONFIG.bodyparts3d;
    expect(bp.priority).toBe(5);
    expect(bp.apiCost).toBe('Free ($0)');
    expect(bp.downloadCost).toBe('Free ($0)');

    // 7. Priority 6 — Sketchfab: Optional fallback, zero paid downloads allowed
    const sf = PROVIDER_CONFIG.sketchfab;
    expect(sf.priority).toBe(6);
    expect(sf.paidSubscriptionRequired).toBe(false);
  });

  test('P2: Domain-specific fallback sequence routing', () => {
    const mgr = new AssetProviderManager();

    // Anatomy must prioritize NIH 3D, Z-Anatomy, BodyParts3D
    const anatomyChain = mgr.getFallbackSequence('anatomy');
    expect(anatomyChain[0]).toBe('nih3d');
    expect(anatomyChain[1]).toBe('zanatomy');
    expect(anatomyChain[2]).toBe('bodyparts3d');

    // Space & History must prioritize Smithsonian 3D
    const spaceChain = mgr.getFallbackSequence('space');
    expect(spaceChain[0]).toBe('smithsonian');

    // Mechanical & Objects must prioritize Poly Haven
    const mechChain = mgr.getFallbackSequence('mechanical');
    expect(mechChain[0]).toBe('polyhaven');

    // Architecture & Civil must prioritize Poly Haven
    const archChain = mgr.getFallbackSequence('architecture');
    expect(archChain[0]).toBe('polyhaven');
  });

  test('P3: Multi-Provider search across free open-access datasets', async () => {
    const mgr = new AssetProviderManager();

    // Search anatomy keyword
    const heartResults = await mgr.search('heart', 'anatomy');
    expect(heartResults.length).toBeGreaterThan(0);
    const heart = heartResults[0];
    expect(heart.verifiedFree).toBe(true);
    expect(heart.apiCost).toBe('Free ($0)');
    expect(heart.components.length).toBeGreaterThan(2);

    // Search space keyword
    const spaceResults = await mgr.search('apollo', 'space');
    expect(spaceResults.length).toBeGreaterThan(0);
    expect(spaceResults[0].providerId).toBe('smithsonian');
    expect(spaceResults[0].license).toContain('Open Access');

    // Search mechanical / object keyword
    const mechResults = await mgr.search('cannon', 'mechanical');
    expect(mechResults.length).toBeGreaterThan(0);
    expect(mechResults[0].providerId).toBe('polyhaven');
    expect(mechResults[0].license).toContain('CC0');
  });

  test('P4: End-to-End local asset pipeline: Download -> Parse -> Sample -> Cache', async () => {
    const mgr = new AssetProviderManager();
    const testRecord = {
      id: 'test_pipeline_engine',
      title: 'Aviation Turbofan Core',
      category: 'mechanical',
      sector: 'Mechanical Engineering',
      providerId: 'polyhaven',
      providerName: 'Poly Haven',
      priority: 1,
      accessType: 'public-api',
      apiCost: 'Free ($0)',
      downloadCost: 'Free ($0)',
      license: 'CC0 Public Domain',
      commercialUse: true,
      author: 'VISION Pipeline',
      downloadUrl: '',
      fileSizeMb: 1.2,
      nodeCount: 1200,
      components: ['Compressor Blades', 'Combustion Chamber', 'Turbine Exhaust'],
      verifiedFree: true,
    };

    const res = await mgr.importModelFromRecord(testRecord, 5000);
    expect(res.record.id).toBe('test_pipeline_engine');
    expect(res.def.name).toBe('Aviation Turbofan Core');
    expect(res.def.imported).toBe(true);
    expect(res.modelPayload.target.length).toBe(15000); // 5000 * 3
    expect(res.modelPayload.offset.length).toBe(20000); // 5000 * 4
    expect(res.modelPayload.labels.length).toBeGreaterThanOrEqual(1);
  });

  test('P5: Browser UI free cloud catalog integration & 1-click import', async ({ page }) => {
    // Intercept external asset downloads for hermetic, offline test repeatability
    const mgr = new AssetProviderManager();
    const fallbackBuffer = Buffer.from(mgr.generateFallbackGLB({ components: ['Desk Surface', 'Metal Frame'] }));
    await page.route('**dl.polyhaven.org/**', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'model/gltf-binary',
        body: fallbackBuffer,
      });
    });

    const noErrors = watchErrors(page);
    await openApp(page);

    // Open import modal
    await page.click('#bImportGLB');
    await expect(page.locator('#importModal')).toBeVisible();

    // Verify tabs are visible
    await expect(page.locator('#btnTabCloud')).toBeVisible();
    await expect(page.locator('#btnTabLocal')).toBeVisible();
    await expect(page.locator('#sectionCloudModels')).toBeVisible();

    // Verify cloud catalog grid is populated with free models
    await page.waitForSelector('#cloudCatalogGrid .cloud-model-card');
    const cards = page.locator('#cloudCatalogGrid .cloud-model-card');
    const count = await cards.count();
    expect(count).toBeGreaterThan(2);

    // Verify license & free provider badges
    const firstTag = await cards.first().locator('.cloud-provider-tag').textContent();
    expect(firstTag?.length).toBeGreaterThan(2);
    const firstMeta = await cards.first().locator('.cloud-model-meta').textContent();
    expect(firstMeta).toContain('Free ($0)');

    // 1-Click download and summon hologram
    const importBtn = cards.first().locator('.cloud-import-btn');
    await importBtn.click();

    // Modal should close and new model is formed
    await expect(page.locator('#importModal')).toBeHidden();
    await play(page, 0.5, null);
    const s = await status(page);
    expect(s.state).toBe('formed');
    expect(s.uploaded).toBeGreaterThanOrEqual(33);

    noErrors();
  });
});
