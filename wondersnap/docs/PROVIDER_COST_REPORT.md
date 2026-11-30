# VISION Universal 3D Holographic Knowledge Platform
## Provider Cost Policy, Verified Free Sources & Licensing Audit Report

---

### 1. Executive Cost & Open-Access Mandate

The VISION platform prioritizes free, publicly accessible, Open Access, and legitimately downloadable 3D assets. The platform architecture eliminates paid API subscriptions, per-model charges, and proprietary commercial dependencies.

```
Zero Paid APIs · Zero Subscription Fees · Zero Per-Download Fees · 100% Free Software Tools
```

---

### 2. Official Provider Cost & Licensing Matrix

| Provider | Access Type | API Cost | Download Cost | Licence | Authentication | Operational Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Poly Haven** (Priority 1) | Public REST API | **Free ($0)** | **Free ($0)** | CC0 Public Domain | None required | **Active Primary Source** |
| **Smithsonian 3D** (Priority 2) | Official 3D API | **Free ($0)** | **Free ($0)** | Smithsonian Open Access (CC0) | None required | **Active Primary Source** |
| **NIH 3D** (Priority 3) | Official Resource | **Free ($0)** | **Free ($0)** | Public Domain / CC0 / CC-BY | None required | **Active Primary Source** |
| **Z-Anatomy** (Priority 4) | GitHub Open Repo | **Free ($0)** | **Free ($0)** | CC BY-SA 4.0 | None required | **Active Primary Source** |
| **BodyParts3D** (Priority 5) | DBCLS Open Dataset | **Free ($0)** | **Free ($0)** | CC BY-SA 2.1 JP | None required | **Active Primary Source** |
| **Sketchfab** (Priority 6) | Official Dev API | Free Tier | Free (CC only) | CC-BY / CC0 (per model) | OAuth / Token required | **Optional Fallback Only** |

---

### 3. Critical Legal & Operational Distinctions

The VISION Asset Management Engine strictly separates and validates 7 distinct tiers of asset metadata:

```
┌────────────────────────────────────────────────────────────────────────┐
│                        ASSET VALIDATION TIERS                          │
├────────────────────────────────────────────────────────────────────────┤
│ 1. API Access Cost       │ $0 (Public endpoints, no credit card)       │
│ 2. Download Cost         │ $0 (Publicly hosted binary assets)          │
│ 3. Asset Licence         │ CC0, Smithsonian OA, CC BY, CC BY-SA        │
│ 4. Commercial Rights     │ Fully permissible under verified licenses    │
│ 5. Attribution Rules     │ Embedded in HUD telemetry & #partCard       │
│ 6. Authentication Level  │ Keyless (Priorities 1-5)                    │
│ 7. Integrity / Format    │ GLTF 2.0 / Binary GLB with node hierarchy   │
└────────────────────────────────────────────────────────────────────────┘
```

> [!IMPORTANT]
> A free API endpoint does not guarantee that every downloadable model is unrestricted. Every candidate model must pass automated license parsing before ingestion into the VISION persistent database (`db.js`).

---

### 4. Domain-Specific Fallback Architecture

When a user requests or searches for a model, the engine queries providers along a verified fallback chain:

```mermaid
flowchart TD
    Req["User / Curriculum Request"] --> Domain{"Classify Domain"}
    
    Domain -->|Anatomy / Medical| A1["1. NIH 3D"]
    A1 -->|Fail / Miss| A2["2. Z-Anatomy"]
    A2 -->|Fail / Miss| A3["3. BodyParts3D"]
    A3 -->|Fail / Miss| A4["4. Smithsonian 3D"]
    A4 -->|Fail / Miss| A5["5. Sketchfab (CC)"]
    
    Domain -->|Space & History| S1["1. Smithsonian 3D"]
    S1 -->|Fail / Miss| S2["2. Poly Haven"]
    S2 -->|Fail / Miss| S3["3. Sketchfab (CC)"]
    
    Domain -->|Mechanical & Vehicles| M1["1. Poly Haven"]
    M1 -->|Fail / Miss| M2["2. Smithsonian 3D"]
    M2 -->|Fail / Miss| M3["3. Sketchfab (CC)"]
    
    Domain -->|Architecture & Civil| C1["1. Poly Haven"]
    C1 -->|Fail / Miss| C2["2. Smithsonian 3D"]
    C2 -->|Fail / Miss| C3["3. Sketchfab (CC)"]
```

---

### 5. Local Zero-Cost Asset Processing Pipeline

All asset transformation, geometry normalization, hierarchy segmentation, and particle sampling occur entirely inside the local client runtime using open-source utilities:

```
Official Free Provider (Poly Haven / Smithsonian / NIH 3D / Z-Anatomy / BodyParts3D)
        │
        ▼
Model Discovery & API Metadata Retrieval
        │
        ▼
Automated Licence Verification (CC0, Open Access, CC-BY, CC-BY-SA)
        │
        ▼
Direct ArrayBuffer Download (Binary .glb / .gltf)
        │
        ▼
Local Binary Header Validation (Magic 0x46546C67 / GLTF 2.0)
        │
        ▼
GLTF Scene Graph & Hierarchy Segmentation (GLTFImporter)
        │
        ▼
Surface Point Cloud Sampling (200,000+ points with barycentric weights)
        │
        ▼
Component Group IDs & Explode Vector Extraction
        │
        ▼
IndexedDB Local-First Offline Cache (`vision-knowledge-db`)
        │
        ▼
VISION Holographic Particle & Mesh Shaders
```

#### Zero-Cost Toolchain Employed:
- **WebGL2 & GLSL 3.00**: In-engine native GPU rendering.
- **GLTFImporter**: Handwritten zero-overhead GLTF/GLB parser and surface sampler.
- **Three.js / GLTFLoader**: Open-source MIT 3D rendering and asset loader utilities.
- **IndexedDB**: Standard browser-native persistent caching with zero hosting cost.

---

### 6. Model Context Protocol (MCP) Policy

- **Core Decoupling**: The core asset pipeline, WebGL renderer, gesture engine, and search catalog do **not** depend on an MCP server. The entire platform functions autonomously in any modern web browser.
- **Optional AI Co-Pilot Extension**: MCP is retained strictly as an optional sidecar interface for future natural-language conversational queries (e.g., automated cross-provider queries and academic paper citation linking).
