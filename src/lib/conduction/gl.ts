// The small part of WebGL2 the line needs: programs that compile in the
// background, indexed meshes and float render targets.

type Value = number | readonly number[];

export type Attribute = { data: Float32Array; size: number };

const head = (stage: "vertex" | "fragment") => `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
${stage === "vertex" ? "#define attribute in\n#define varying out" : "#define varying in\n#define texture2D texture\nout highp vec4 outColor;\n#define gl_FragColor outColor"}
`;

export class Program {
  readonly handle: WebGLProgram;
  private shaders: WebGLShader[];
  private uniforms: Map<string, WebGLUniformLocation> | null = null;

  /** `attributes` fixes the slots, so any mesh built with the same list fits. */
  constructor(
    private gl: WebGL2RenderingContext,
    vertex: string,
    fragment: string,
    attributes: readonly string[],
  ) {
    const program = gl.createProgram();
    const shader = (type: number, source: string) => {
      const s = gl.createShader(type);
      if (!s) throw new Error("WebGL context lost");
      gl.shaderSource(s, source);
      gl.compileShader(s);
      gl.attachShader(program, s);
      return s;
    };
    this.handle = program;
    this.shaders = [shader(gl.VERTEX_SHADER, head("vertex") + vertex), shader(gl.FRAGMENT_SHADER, head("fragment") + fragment)];
    attributes.forEach((name, i) => gl.bindAttribLocation(program, i, name));
    gl.linkProgram(program);
  }

  /** True once linking is done. Never blocks when the browser can compile in parallel. */
  ready(parallel: { COMPLETION_STATUS_KHR: number } | null) {
    return !parallel || this.gl.isContextLost() || !!this.gl.getProgramParameter(this.handle, parallel.COMPLETION_STATUS_KHR);
  }

  /** Call after `ready`. */
  finish() {
    const { gl, handle } = this;
    if (this.uniforms) return;
    if (!gl.getProgramParameter(handle, gl.LINK_STATUS)) {
      throw new Error(`Shader failed: ${gl.getProgramInfoLog(handle)} ${this.shaders.map((s) => gl.getShaderInfoLog(s)).join(" ")}`);
    }
    this.shaders.forEach((s) => gl.deleteShader(s));
    this.shaders = [];
    this.uniforms = new Map();
    const count = gl.getProgramParameter(handle, gl.ACTIVE_UNIFORMS) as number;
    for (let i = 0; i < count; i++) {
      const name = gl.getActiveUniform(handle, i)!.name;
      this.uniforms.set(name, gl.getUniformLocation(handle, name)!);
    }
  }

  /** Bind the program and set its uniforms. Names the shader doesn't use are skipped. */
  use(values: Record<string, Value>) {
    const { gl } = this;
    gl.useProgram(this.handle);
    for (const name in values) {
      const at = this.uniforms?.get(name);
      if (!at) continue;
      const v = values[name];
      if (typeof v === "number") gl.uniform1f(at, v);
      else if (v.length === 2) gl.uniform2f(at, v[0], v[1]);
      else if (v.length === 3) gl.uniform3f(at, v[0], v[1], v[2]);
      else gl.uniform4f(at, v[0], v[1], v[2], v[3]);
    }
  }

  /** Point a sampler at a texture unit. The program must be in use. */
  texture(name: string, unit: number, texture: WebGLTexture) {
    const { gl } = this;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.uniform1i(this.uniforms?.get(name) ?? null, unit);
  }

}

const compiled = new WeakMap<WebGL2RenderingContext, Map<string, Program>>();

/** A program, compiled once for as long as the canvas is kept (canvas.ts), so coming back to the home page doesn't wait for it again. */
export function program(gl: WebGL2RenderingContext, vertex: string, fragment: string, attributes: readonly string[]) {
  let all = compiled.get(gl);
  if (!all) compiled.set(gl, (all = new Map()));
  const key = vertex + fragment;
  let p = all.get(key);
  if (!p) all.set(key, (p = new Program(gl, vertex, fragment, attributes)));
  return p;
}

export class Mesh {
  private vao: WebGLVertexArrayObject;
  private buffers: WebGLBuffer[] = [];
  private count: number;

  /** Attributes go in the same order as the program's list. */
  constructor(
    private gl: WebGL2RenderingContext,
    attributes: readonly Attribute[],
    index: Uint32Array,
  ) {
    this.vao = gl.createVertexArray();
    this.count = index.length;
    gl.bindVertexArray(this.vao);
    const buffer = (target: number, data: Float32Array | Uint32Array) => {
      const b = gl.createBuffer();
      this.buffers.push(b);
      gl.bindBuffer(target, b);
      gl.bufferData(target, data, gl.STATIC_DRAW);
    };
    attributes.forEach(({ data, size }, i) => {
      buffer(gl.ARRAY_BUFFER, data);
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, 0, 0);
    });
    buffer(gl.ELEMENT_ARRAY_BUFFER, index);
    gl.bindVertexArray(null);
  }

  draw() {
    this.gl.bindVertexArray(this.vao);
    this.gl.drawElements(this.gl.TRIANGLES, this.count, this.gl.UNSIGNED_INT, 0);
  }

  dispose() {
    this.gl.deleteVertexArray(this.vao);
    this.buffers.forEach((b) => this.gl.deleteBuffer(b));
  }
}

/** A half-float texture you can draw into. */
export class Target {
  readonly texture: WebGLTexture;
  readonly buffer: WebGLFramebuffer;
  width = 0;
  height = 0;

  constructor(private gl: WebGL2RenderingContext) {
    this.texture = gl.createTexture();
    this.buffer = gl.createFramebuffer();
  }

  resize(w: number, h: number) {
    if (w === this.width && h === this.height) return;
    const { gl } = this;
    this.width = w;
    this.height = h;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.buffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.texture, 0);
  }

  bind() {
    this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, this.buffer);
    this.gl.viewport(0, 0, this.width, this.height);
  }

  dispose() {
    this.gl.deleteTexture(this.texture);
    this.gl.deleteFramebuffer(this.buffer);
  }
}

/** Wait for programs to link without blocking the page. Gives up quietly once `cancelled`. */
export async function link(gl: WebGL2RenderingContext, programs: readonly Program[], cancelled: () => boolean) {
  const parallel = gl.getExtension("KHR_parallel_shader_compile") as { COMPLETION_STATUS_KHR: number } | null;
  while (!cancelled() && !programs.every((p) => p.ready(parallel))) await new Promise((r) => setTimeout(r, 10));
  if (cancelled()) return;
  if (gl.isContextLost()) throw new Error("WebGL context lost");
  programs.forEach((p) => p.finish());
}
