// Realistic 3D Mesh Renderer (Layer 1 of the Hybrid Visualization Architecture)
// Shares the WebGL2 context with the transform feedback particle engine.
// Provides depth-tested Blinn-Phong surface lighting, cutaway clipping, component highlighting, and mode blending.

export const VIEW_MODES = {
  REALISTIC: 'realistic',       // Pure realistic shaded 3D mesh
  HOLOGRAM: 'hologram',         // Hologram: Cyan/blue emissive, Fresnel glow, scanlines
  WIREFRAME: 'wireframe',       // High-tech wireframe mode
  PARTICLES: 'particles',       // Pure glowing GPU particle hologram
  HYBRID: 'hybrid',             // Hybrid: Subtle translucent mesh + radiant particle overlay (Default)
  EXPLODED: 'exploded',         // Exploded assembly view
  CUTAWAY: 'cutaway',           // Internal cross-section slice
  EDUCATIONAL: 'educational',   // Isolated/highlighted components with educational metadata
  INSPECTION: 'inspection',     // XR / Component inspection
  ANIMATION: 'animation'        // Live mechanical/biological articulated animation
};

const MESH_VS = `#version 300 es
layout(location = 0) in vec3 in_pos;
layout(location = 1) in vec3 in_normal;
layout(location = 2) in vec3 in_color;
layout(location = 3) in vec3 in_offset;
layout(location = 4) in float in_part_id;

uniform mat4 u_mvp;
uniform mat4 u_model;
uniform mat3 u_normal_mat;
uniform float u_explode;
uniform float u_scale;
uniform vec3 u_excenter;
uniform float u_sel;
uniform vec3 u_pull;
uniform float u_cut_on;
uniform float u_cut;

out vec3 v_normal;
out vec3 v_world_pos;
out vec3 v_color;
out float v_sel;
out float v_cut_dist;

void main() {
  if (u_sel > -50.0 && abs(in_part_id - u_sel) >= 0.1) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  vec3 pos = (in_pos + in_offset * u_explode - u_excenter * u_explode) * u_scale;
  if (abs(in_part_id - u_sel) < 0.1) {
    pos += u_pull;
  }

  vec4 world = u_model * vec4(pos, 1.0);
  v_world_pos = world.xyz;
  v_normal = normalize(u_normal_mat * in_normal);
  v_color = in_color;
  v_sel = (abs(in_part_id - u_sel) < 0.1) ? 1.0 : 0.0;
  v_cut_dist = (u_cut_on > 0.5) ? (v_world_pos.x - u_cut) : 1.0;

  gl_Position = u_mvp * vec4(pos, 1.0);
}
`;

const MESH_FS = `#version 300 es
precision highp float;

in vec3 v_normal;
in vec3 v_world_pos;
in vec3 v_color;
in float v_sel;
in float v_cut_dist;

uniform float u_mesh_alpha;
uniform vec3 u_sel_color;
uniform vec3 u_light_dir;
uniform int u_mode;
uniform float u_time;

out vec4 frag_color;

void main() {
  if (v_cut_dist < 0.0) discard;

  vec3 N = normalize(v_normal);
  vec3 L = normalize(u_light_dir);
  vec3 V = normalize(-v_world_pos);
  vec3 H = normalize(L + V);

  float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);

  if (u_mode == 1) {
    // HOLOGRAM MODE: Cybernetic cyan emissive + moving scanlines + radiant Fresnel
    float scanline = 0.75 + 0.25 * sin(v_world_pos.y * 36.0 + u_time * 5.0);
    vec3 holoColor = vec3(0.0, 0.88, 1.0) * scanline;
    vec3 rim = fresnel * vec3(0.2, 0.95, 1.0) * 0.8;
    vec3 col = holoColor * 0.6 + rim;
    if (v_sel > 0.5) col = col * 1.8 + vec3(0.3, 0.2, 0.0);
    frag_color = vec4(col, min(u_mesh_alpha, 0.75));
    return;
  }

  // Blinn-Phong Shading
  float diff = max(dot(N, L), 0.0);
  float spec = pow(max(dot(N, H), 0.0), 32.0);
  vec3 ambient = 0.24 * v_color;
  vec3 diffuse = 0.70 * diff * v_color;
  vec3 specular = 0.25 * spec * vec3(1.0);

  vec3 base = ambient + diffuse + specular;

  // Highlight if selected: preserve authentic colors with radiant brightness
  if (v_sel > 0.5) {
    base = base * 1.6 + vec3(0.12, 0.10, 0.06);
  }

  // Holographic rim Fresnel effect
  vec3 rim = fresnel * vec3(0.0, 0.85, 1.0) * 0.45;

  frag_color = vec4(base + rim, u_mesh_alpha);
}
`;

export class MeshRenderer {
  constructor(gl) {
    this.gl = gl;
    this.program = this.createProgram(MESH_VS, MESH_FS);
    this.vao = gl.createVertexArray();
    this.vbo = gl.createBuffer();
    this.ibo = gl.createBuffer();
    this.vertexCount = 0;
    this.indexCount = 0;
    this.viewMode = VIEW_MODES.HYBRID;
    this.currentMesh = null;
  }

  createProgram(vsSrc, fsSrc) {
    const gl = this.gl;
    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        console.warn('Mesh shader failed: ' + gl.getShaderInfoLog(s));
        return null;
      }
      return s;
    };
    const vs = compile(gl.VERTEX_SHADER, vsSrc);
    const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return null;
    const p = gl.createProgram();
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      console.warn('Mesh program link failed: ' + gl.getProgramInfoLog(p));
      return null;
    }
    return p;
  }

  setMesh(meshData) {
    if (!this.program || !meshData || !meshData.vertices) return;
    const gl = this.gl;
    this.currentMesh = meshData;
    this.vertexCount = meshData.vertices.length / 13; // pos(3) + norm(3) + col(3) + offset(3) + partId(1)
    this.indexCount = meshData.indices ? meshData.indices.length : 0;

    gl.bindVertexArray(this.vao);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    gl.bufferData(gl.ARRAY_BUFFER, meshData.vertices, gl.STATIC_DRAW);

    const stride = 13 * 4; // 13 floats * 4 bytes
    // loc 0: pos (vec3)
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, stride, 0);
    // loc 1: normal (vec3)
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, stride, 3 * 4);
    // loc 2: color (vec3)
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 3, gl.FLOAT, false, stride, 6 * 4);
    // loc 3: offset (vec3)
    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3, 3, gl.FLOAT, false, stride, 9 * 4);
    // loc 4: part_id (float)
    gl.enableVertexAttribArray(4);
    gl.vertexAttribPointer(4, 1, gl.FLOAT, false, stride, 12 * 4);

    if (meshData.indices) {
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ibo);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, meshData.indices, gl.STATIC_DRAW);
    }

    gl.bindVertexArray(null);
  }

  setViewMode(mode) {
    if (Object.values(VIEW_MODES).includes(mode)) {
      this.viewMode = mode;
    }
  }

  render(params) {
    if (!this.program || this.viewMode === VIEW_MODES.PARTICLES) return; // Pure particles, skip mesh pass
    if (this.vertexCount === 0) return;

    const gl = this.gl;
    gl.useProgram(this.program);

    // Alpha blending based on visualization mode
    let alpha = 0.85;
    if (this.viewMode === VIEW_MODES.REALISTIC) alpha = 1.0;
    else if (this.viewMode === VIEW_MODES.HYBRID) alpha = 0.45; // Translucent underneath glowing particles
    else if (this.viewMode === VIEW_MODES.HOLOGRAM) alpha = 0.70;

    let modeInt = 0;
    if (this.viewMode === VIEW_MODES.HOLOGRAM) modeInt = 1;
    else if (this.viewMode === VIEW_MODES.WIREFRAME) modeInt = 2;

    // Uniform locations
    let modelMat = params.modelMatrix;
    if (!modelMat && params.normalMatrix && params.normalMatrix.length === 9) {
      const R = params.normalMatrix;
      modelMat = [
        R[0], R[1], R[2], 0,
        R[3], R[4], R[5], 0,
        R[6], R[7], R[8], 0,
        0, 0, 0, 1
      ];
    }
    const u = (name) => gl.getUniformLocation(this.program, name);
    gl.uniformMatrix4fv(u('u_mvp'), false, params.projView);
    gl.uniformMatrix4fv(u('u_model'), false, modelMat || [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]);
    gl.uniformMatrix3fv(u('u_normal_mat'), false, params.normalMatrix || [1,0,0, 0,1,0, 0,0,1]);
    gl.uniform1f(u('u_explode'), params.explode || 0);
    gl.uniform1f(u('u_scale'), params.scale || 1);
    gl.uniform3fv(u('u_excenter'), params.exCenter || [0, 0, 0]);
    gl.uniform1f(u('u_sel'), params.sel ?? -100);
    gl.uniform3fv(u('u_pull'), params.pull || [0, 0, 0]);
    gl.uniform1f(u('u_cut_on'), params.cutOn ? 1.0 : 0.0);
    gl.uniform1f(u('u_cut'), params.cut || 0.0);
    gl.uniform1f(u('u_mesh_alpha'), alpha);
    gl.uniform3fv(u('u_sel_color'), params.selColor || [1.0, 0.68, 0.12]);
    gl.uniform3fv(u('u_light_dir'), [0.577, 0.577, 0.577]);
    gl.uniform1i(u('u_mode'), modeInt);
    gl.uniform1f(u('u_time'), params.t || 0.0);

    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    if (alpha < 1.0) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    }

    gl.bindVertexArray(this.vao);
    if (this.indexCount > 0) {
      gl.drawElements(gl.TRIANGLES, this.indexCount, gl.UNSIGNED_INT, 0);
    } else {
      gl.drawArrays(gl.TRIANGLES, 0, this.vertexCount);
    }
    gl.bindVertexArray(null);

    // Restore WebGL additive blending state for the particle engine
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
  }
}
