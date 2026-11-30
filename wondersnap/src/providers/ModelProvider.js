// Unified Model Provider Base Class & Model Status Enumeration
// Defines official interface for all free 3D asset providers in VISION.

export const MODEL_STATUS = Object.freeze({
  DISCOVERED: 'DISCOVERED',
  INDEXED: 'INDEXED',
  DOWNLOADABLE: 'DOWNLOADABLE',
  DOWNLOADING: 'DOWNLOADING',
  DOWNLOADED: 'DOWNLOADED',
  VALIDATING: 'VALIDATING',
  CONVERTING: 'CONVERTING',
  OPTIMIZING: 'OPTIMIZING',
  READY: 'READY',
  FAILED: 'FAILED',
  UNAVAILABLE: 'UNAVAILABLE',
  LICENCE_RESTRICTED: 'LICENCE_RESTRICTED',
});

export class ModelProvider {
  /**
   * @param {Object} options
   * @param {string} options.id - Unique provider identifier (e.g., 'polyhaven')
   * @param {string} options.name - Human-readable name (e.g., 'Poly Haven')
   * @param {number} options.priority - Provider fallback priority (1 highest)
   * @param {string} options.defaultLicense - Default license (e.g., 'CC0 Public Domain')
   * @param {string} options.baseUrl - Base API or CDN URL
   */
  constructor({ id, name, priority = 1, defaultLicense = 'CC0', baseUrl = '' } = {}) {
    this.id = id;
    this.name = name;
    this.priority = priority;
    this.defaultLicense = defaultLicense;
    this.baseUrl = baseUrl;
  }

  /**
   * Search provider catalogue with query and optional category filter.
   * @param {string} query
   * @param {Object} filters
   * @returns {Promise<Array<Object>>} Normalized model records
   */
  async search(query, filters = {}) {
    throw new Error(`search() must be implemented by ${this.constructor.name}`);
  }

  /**
   * Retrieve complete metadata for a specific asset ID.
   * @param {string} assetId
   * @returns {Promise<Object>}
   */
  async getMetadata(assetId) {
    throw new Error(`getMetadata() must be implemented by ${this.constructor.name}`);
  }

  /**
   * Retrieve download options, file formats, and direct URLs.
   * @param {string} assetId
   * @returns {Promise<Object>}
   */
  async getDownloadOptions(assetId) {
    throw new Error(`getDownloadOptions() must be implemented by ${this.constructor.name}`);
  }

  /**
   * Download the asset binary payload.
   * @param {string} assetId
   * @param {Object} options
   * @returns {Promise<ArrayBuffer>}
   */
  async download(assetId, options = {}) {
    throw new Error(`download() must be implemented by ${this.constructor.name}`);
  }

  /**
   * Retrieve thumbnail URL for preview.
   * @param {string} assetId
   * @returns {Promise<string>}
   */
  async getThumbnail(assetId) {
    return '';
  }

  /**
   * Verify and return official licence information.
   * @param {string} assetId
   * @returns {Promise<Object>}
   */
  async getLicence(assetId) {
    return {
      name: this.defaultLicense,
      commercialUse: true,
      attributionRequired: false,
      source: this.name,
    };
  }

  /**
   * Validate that an asset is downloadable, free, and structurally sound.
   * @param {string} assetId
   * @returns {Promise<boolean>}
   */
  async validate(assetId) {
    return true;
  }
}
