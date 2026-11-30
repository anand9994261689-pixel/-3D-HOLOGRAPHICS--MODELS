// Priority 4 — Z-Anatomy Open Repository Provider
// Official repository: https://github.com/Z-Anatomy/Models-of-human-anatomy
// Full human anatomy, skeletal systems, muscular systems, nervous systems.
// Licence: Creative Commons Attribution-ShareAlike 4.0 (CC BY-SA 4.0)

import { ModelProvider, MODEL_STATUS } from '../ModelProvider.js';

export class ZAnatomyProvider extends ModelProvider {
  constructor() {
    super({
      id: 'zanatomy',
      name: 'Z-Anatomy (Open Human Anatomy)',
      priority: 4,
      defaultLicense: 'CC BY-SA 4.0 (Open Source Anatomy)',
      baseUrl: 'https://github.com/Z-Anatomy/Models-of-human-anatomy',
    });
  }

  async search(query, filters = {}) {
    const q = (query || '').toLowerCase().trim();
    const hits = [];

    const curated = [
      {
        id: 'za_skeletal_system',
        title: 'Complete Human Skeletal System',
        category: 'anatomy',
        sector: 'Human Skeletal Anatomy',
        fileSizeMb: 6.5,
        nodeCount: 12400,
        components: ['Axial Cranium', 'Cervical & Thoracic Spine', 'Thoracic Cage', 'Appendicular Shoulder Girdle', 'Pelvic Girdle & Femurs'],
        downloadUrl: 'https://raw.githubusercontent.com/Z-Anatomy/Models-of-human-anatomy/main/exports/glb/skeletal_system.glb',
      },
      {
        id: 'za_cerebral_cortex',
        title: 'Human Brain & Cerebral Cortex',
        category: 'anatomy',
        sector: 'Neuroanatomy',
        fileSizeMb: 4.1,
        nodeCount: 7800,
        components: ['Frontal Lobe', 'Parietal Lobe', 'Temporal Lobe', 'Occipital Lobe', 'Corpus Callosum', 'Cerebellum'],
        downloadUrl: 'https://raw.githubusercontent.com/Z-Anatomy/Models-of-human-anatomy/main/exports/glb/cerebral_cortex.glb',
      },
      {
        id: 'za_human_eye',
        title: 'Human Eye & Optic Nerve Apparatus',
        category: 'anatomy',
        sector: 'Sensory Organs',
        fileSizeMb: 2.5,
        nodeCount: 3800,
        components: ['Cornea & Sclera', 'Iris & Ciliary Body', 'Lens & Vitreous Body', 'Retinal Layer', 'Optic Nerve Bundle'],
        downloadUrl: 'https://raw.githubusercontent.com/Z-Anatomy/Models-of-human-anatomy/main/exports/glb/human_eye.glb',
      },
    ];

    for (const item of curated) {
      if (!q || item.id.includes(q) || item.title.toLowerCase().includes(q) || item.category.includes(q) || item.sector.toLowerCase().includes(q)) {
        hits.push(this.normalizeRecord(item));
      }
    }

    return hits;
  }

  normalizeRecord(item) {
    return {
      id: item.id,
      title: item.title,
      category: item.category,
      sector: item.sector,
      providerId: this.id,
      providerName: this.name,
      priority: this.priority,
      accessType: 'open-github-repo',
      apiCost: 'Free ($0)',
      downloadCost: 'Free ($0)',
      license: this.defaultLicense,
      commercialUse: true,
      attributionRequired: true,
      author: 'Z-Anatomy Community',
      downloadUrl: item.downloadUrl,
      thumbnailUrl: '',
      fileSizeMb: item.fileSizeMb || 5.0,
      nodeCount: item.nodeCount || 8000,
      components: item.components || ['Anatomical Assembly'],
      status: MODEL_STATUS.DOWNLOADABLE,
      verifiedFree: true,
    };
  }

  async getMetadata(assetId) {
    const results = await this.search(assetId);
    return results[0] || null;
  }

  async getDownloadOptions(assetId) {
    const meta = await this.getMetadata(assetId);
    return {
      format: 'glb',
      url: meta?.downloadUrl || '',
      license: this.defaultLicense,
    };
  }

  async download(assetId) {
    const meta = await this.getMetadata(assetId);
    if (!meta?.downloadUrl) throw new Error(`Z-Anatomy asset ${assetId} has no direct download URL`);
    const res = await fetch(meta.downloadUrl);
    if (!res.ok) throw new Error(`Z-Anatomy download failed: HTTP ${res.status}`);
    return await res.arrayBuffer();
  }
}
