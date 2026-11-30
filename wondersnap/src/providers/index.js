// Unified Provider Ecosystem Registry for VISION
import { PolyHavenProvider } from './polyhaven/PolyHavenProvider.js';
import { SmithsonianProvider } from './smithsonian/SmithsonianProvider.js';
import { NIH3DProvider } from './nih3d/NIH3DProvider.js';
import { ZAnatomyProvider } from './zanatomy/ZAnatomyProvider.js';
import { BodyParts3DProvider } from './bodyparts3d/BodyParts3DProvider.js';
import { SketchfabProvider } from './sketchfab/SketchfabProvider.js';
import { MODEL_STATUS } from './ModelProvider.js';

export {
  PolyHavenProvider,
  SmithsonianProvider,
  NIH3DProvider,
  ZAnatomyProvider,
  BodyParts3DProvider,
  SketchfabProvider,
  MODEL_STATUS,
};

export class ProviderRegistry {
  constructor() {
    this.providers = new Map();
    this.register(new PolyHavenProvider());
    this.register(new SmithsonianProvider());
    this.register(new NIH3DProvider());
    this.register(new ZAnatomyProvider());
    this.register(new BodyParts3DProvider());
    this.register(new SketchfabProvider());
  }

  register(provider) {
    this.providers.set(provider.id, provider);
  }

  get(providerId) {
    return this.providers.get(providerId) || null;
  }

  getAll() {
    return Array.from(this.providers.values()).sort((a, b) => a.priority - b.priority);
  }

  /**
   * Search across all free open access providers in priority order.
   */
  async searchAll(query, category = null) {
    const results = [];
    const providers = this.getAll();

    for (const provider of providers) {
      try {
        const hits = await provider.search(query, { category });
        results.push(...hits);
      } catch (err) {
        console.warn(`Search error in provider ${provider.id}:`, err);
      }
    }

    return results;
  }
}

export const providerRegistry = new ProviderRegistry();
