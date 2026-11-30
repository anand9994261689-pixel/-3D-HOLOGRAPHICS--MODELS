// Three.js Real 3D Mesh Scene Manager (VISION Engine)
// Provides PBR Mesh Rendering, GLTFLoader, OrbitControls, Raycaster picking,
// Component hierarchy traversal, AnimationMixer, and Holographic shader materials.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const THREE_VIEW_MODES = {
  REALISTIC: 'realistic',
  HOLOGRAM: 'hologram',
  WIREFRAME: 'wireframe',
  INSPECTION: 'inspection',
};

export class ThreeSceneManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(45, (canvas?.width || 800) / (canvas?.height || 600), 0.1, 100);
    this.camera.position.set(0, 0, 3.2);

    this.renderer = null;
    this.raycaster = new THREE.Raycaster();
    this.loader = new GLTFLoader();
    this.currentModel = null;
    this.currentGltf = null;
    this.mixer = null;
    this.lastTime = performance.now();
    this.viewMode = THREE_VIEW_MODES.REALISTIC;
    this.selectedMesh = null;
    this.components = [];

    this.initLights();
  }

  initLights() {
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
    this.scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0xffffff, 1.2);
    dirLight1.position.set(5, 10, 7);
    this.scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0x00d4ff, 0.6);
    dirLight2.position.set(-5, -3, -5);
    this.scene.add(dirLight2);

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x1a2236, 0.5);
    this.scene.add(hemiLight);
  }

  /**
   * Load a GLB / glTF from ArrayBuffer or URL.
   */
  async loadModel(dataOrUrl) {
    return new Promise((resolve, reject) => {
      const onLoad = (gltf) => {
        if (this.currentModel) {
          this.scene.remove(this.currentModel);
          this.disposeObject(this.currentModel);
        }

        this.currentGltf = gltf;
        this.currentModel = gltf.scene;
        this.components = [];

        // Center and normalize scale
        const box = new THREE.Box3().setFromObject(this.currentModel);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z) || 1.0;
        const scale = 2.0 / maxDim;

        this.currentModel.scale.setScalar(scale);
        this.currentModel.position.sub(center.multiplyScalar(scale));

        // Index components and preserve original materials
        this.currentModel.traverse((child) => {
          if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
            child.userData.originalMaterial = child.material;
            this.components.push({
              id: child.uuid,
              name: child.name || `Component_${this.components.length + 1}`,
              mesh: child,
            });
          }
        });

        // Set up animations if available
        if (gltf.animations && gltf.animations.length > 0) {
          this.mixer = new THREE.AnimationMixer(this.currentModel);
          gltf.animations.forEach((clip) => {
            this.mixer.clipAction(clip).play();
          });
        } else {
          this.mixer = null;
        }

        this.scene.add(this.currentModel);
        this.applyViewMode(this.viewMode);
        resolve({
          scene: this.currentModel,
          components: this.components,
          animations: gltf.animations || [],
        });
      };

      if (typeof dataOrUrl === 'string') {
        this.loader.load(dataOrUrl, onLoad, undefined, reject);
      } else {
        this.loader.parse(dataOrUrl, '', onLoad, reject);
      }
    });
  }

  /**
   * Apply Visual Mode: REALISTIC, HOLOGRAM, WIREFRAME, INSPECTION.
   */
  applyViewMode(mode) {
    this.viewMode = mode;
    if (!this.currentModel) return;

    this.currentModel.traverse((child) => {
      if (!child.isMesh) return;

      if (mode === THREE_VIEW_MODES.REALISTIC) {
        child.material = child.userData.originalMaterial || new THREE.MeshStandardMaterial({ color: 0x00f0ff, roughness: 0.3, metalness: 0.2 });
        child.material.wireframe = false;
        child.visible = true;
      } else if (mode === THREE_VIEW_MODES.HOLOGRAM) {
        child.material = new THREE.MeshStandardMaterial({
          color: 0x00e5ff,
          emissive: 0x004466,
          roughness: 0.1,
          metalness: 0.9,
          transparent: true,
          opacity: 0.65,
          wireframe: false,
        });
        child.visible = true;
      } else if (mode === THREE_VIEW_MODES.WIREFRAME) {
        child.material = new THREE.MeshBasicMaterial({
          color: 0x00f0ff,
          wireframe: true,
          transparent: true,
          opacity: 0.8,
        });
        child.visible = true;
      } else if (mode === THREE_VIEW_MODES.INSPECTION) {
        if (this.selectedMesh) {
          child.visible = (child === this.selectedMesh);
        } else {
          child.visible = true;
        }
      }
    });
  }

  /**
   * Explode mesh components outward based on distance from center.
   */
  setExplode(factor = 0) {
    if (!this.currentModel) return;
    this.currentModel.traverse((child) => {
      if (!child.isMesh) return;
      if (!child.userData.origPos) {
        child.userData.origPos = child.position.clone();
      }
      const dir = child.userData.origPos.clone().normalize();
      child.position.copy(child.userData.origPos).addScaledVector(dir, factor * 0.8);
    });
  }

  /**
   * Raycast screen coordinate (normalized -1 to +1) to select a component mesh.
   */
  selectAt(normX, normY) {
    if (!this.currentModel) return null;
    this.raycaster.setFromCamera(new THREE.Vector2(normX, normY), this.camera);
    const hits = this.raycaster.intersectObjects(this.currentModel.children, true);

    if (hits.length > 0) {
      const hitMesh = hits[0].object;
      this.highlightMesh(hitMesh);
      return {
        name: hitMesh.name || 'Component',
        id: hitMesh.uuid,
        mesh: hitMesh,
        point: hits[0].point,
      };
    }
    this.highlightMesh(null);
    return null;
  }

  highlightMesh(mesh) {
    this.selectedMesh = mesh;
    if (!this.currentModel) return;

    this.currentModel.traverse((child) => {
      if (!child.isMesh) return;
      if (mesh && child === mesh) {
        if (child.material.emissive) {
          child.material.emissive.setHex(0xffaa00);
        }
      } else {
        if (child.material.emissive) {
          child.material.emissive.setHex(this.viewMode === THREE_VIEW_MODES.HOLOGRAM ? 0x004466 : 0x000000);
        }
      }
    });
  }

  update(dt = null) {
    const now = performance.now();
    const delta = dt !== null ? dt : (now - (this.lastTime || now)) / 1000;
    this.lastTime = now;
    if (this.mixer) {
      this.mixer.update(delta);
    }
  }

  disposeObject(obj) {
    if (!obj) return;
    obj.traverse((child) => {
      if (child.isMesh) {
        if (child.geometry) child.geometry.dispose();
        if (child.material) {
          if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
          else child.material.dispose();
        }
      }
    });
  }
}
