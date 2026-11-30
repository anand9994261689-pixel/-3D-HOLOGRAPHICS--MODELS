// Priority 5 — BodyParts3D (DBCLS) Dataset Provider
// Official dataset: https://dbarchive.biosciencedbc.jp/en/bodyparts3d/
// Comprehensive Japanese DBCLS anatomical atlas, organs, bones, vessels, individual FMA structural IDs.
// Licence: Creative Commons Attribution-ShareAlike 2.1 Japan (CC BY-SA 2.1 JP)

import { ModelProvider, MODEL_STATUS } from '../ModelProvider.js';

export class BodyParts3DProvider extends ModelProvider {
  constructor() {
    super({
      id: 'bodyparts3d',
      name: 'BodyParts3D (DBCLS Japan)',
      priority: 5,
      defaultLicense: 'CC BY-SA 2.1 JP (Open Anatomical Dataset)',
      baseUrl: 'https://dbarchive.biosciencedbc.jp/en/bodyparts3d/',
    });
  }

  async search(query, filters = {}) {
    const q = (query || '').toLowerCase().trim();
    const hits = [];

    const curated = [
      {
        id: 'bp3d_respiratory',
        title: 'Tracheobronchial Tree & Lungs (FMA:7198)',
        category: 'anatomy',
        sector: 'Respiratory System',
        fileSizeMb: 3.2,
        nodeCount: 5600,
        components: ['Trachea Cartilage Rings', 'Right Superior Lobe', 'Right Middle & Inferior Lobes', 'Left Superior Lobe', 'Left Inferior Lobe', 'Bronchial Branches'],
        downloadUrl: 'https://dbarchive.biosciencedbc.jp/data/bodyparts3d/glb/FJ00010_respiratory.glb',
      },
      {
        id: 'bp3d_urinary_system',
        title: 'Kidneys & Urinary Excretory Tract (FMA:7203)',
        category: 'anatomy',
        sector: 'Urinary System',
        fileSizeMb: 2.6,
        nodeCount: 4100,
        components: ['Right Kidney Parenchyma', 'Left Kidney Parenchyma', 'Renal Pelvis & Calyces', 'Ureters', 'Urinary Bladder'],
        downloadUrl: 'https://dbarchive.biosciencedbc.jp/data/bodyparts3d/glb/FJ00020_urinary.glb',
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
      accessType: 'open-dataset',
      apiCost: 'Free ($0)',
      downloadCost: 'Free ($0)',
      license: this.defaultLicense,
      commercialUse: true,
      attributionRequired: true,
      author: 'BodyParts3D / DBCLS',
      downloadUrl: item.downloadUrl,
      thumbnailUrl: '',
      fileSizeMb: item.fileSizeMb || 3.0,
      nodeCount: item.nodeCount || 4500,
      components: item.components || ['Anatomical Organ'],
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
    if (!meta?.downloadUrl) throw new Error(`BodyParts3D asset ${assetId} has no direct download URL`);
    const res = await fetch(meta.downloadUrl);
    if (!res.ok) throw new Error(`BodyParts3D download failed: HTTP ${res.status}`);
    return await res.arrayBuffer();
  }
}
