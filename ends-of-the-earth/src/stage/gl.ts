// A thin layer over WebGL2: programs, textures and render targets.
export type GL = WebGL2RenderingContext;
export type Uniform = number | boolean | number[] | Float32Array | { tex: WebGLTexture; array?: boolean };

export class Program {
  readonly p: WebGLProgram;
  private u = new Map<string, { loc: WebGLUniformLocation; type: number; size: number }>();
  constructor(private gl: GL, name: string, vs: string, fs: string) {
    const make = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, `#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler2DArray;\n${src}`);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(`${name}: ${gl.getShaderInfoLog(s)}`);
      return s;
    };
    this.p = gl.createProgram()!;
    gl.attachShader(this.p, make(gl.VERTEX_SHADER, vs));
    gl.attachShader(this.p, make(gl.FRAGMENT_SHADER, fs));
    ["aPos", "aA", "aB", "aC"].forEach((a, i) => gl.bindAttribLocation(this.p, i, a));
    gl.linkProgram(this.p);
    if (!gl.getProgramParameter(this.p, gl.LINK_STATUS)) throw new Error(`${name}: ${gl.getProgramInfoLog(this.p)}`);
    const n = gl.getProgramParameter(this.p, gl.ACTIVE_UNIFORMS) as number;
    for (let i = 0; i < n; i++) {
      const a = gl.getActiveUniform(this.p, i)!;
      const key = a.name.replace("[0]", "");
      this.u.set(key, { loc: gl.getUniformLocation(this.p, a.name)!, type: a.type, size: a.size });
    }
  }
  use(values: Record<string, Uniform | undefined>) {
    const { gl } = this;
    gl.useProgram(this.p);
    let unit = 0;
    for (const [k, v] of Object.entries(values)) {
      const u = this.u.get(k);
      if (!u || v === undefined) continue;
      if (typeof v === "object" && "tex" in v) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(v.array ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D, v.tex);
        gl.uniform1i(u.loc, unit++);
      } else if (typeof v === "number" || typeof v === "boolean") {
        if (u.type === gl.INT || u.type === gl.BOOL) gl.uniform1i(u.loc, Number(v));
        else gl.uniform1f(u.loc, Number(v));
      } else if (u.type === gl.FLOAT) gl.uniform1fv(u.loc, v);
      else if (u.type === gl.FLOAT_VEC2) gl.uniform2fv(u.loc, v);
      else if (u.type === gl.FLOAT_VEC3) gl.uniform3fv(u.loc, v);
      else if (u.type === gl.FLOAT_VEC4) gl.uniform4fv(u.loc, v);
      else if (u.type === gl.FLOAT_MAT3) gl.uniformMatrix3fv(u.loc, false, v);
      else if (u.type === gl.FLOAT_MAT4) gl.uniformMatrix4fv(u.loc, false, v);
    }
    return this;
  }
}

export type Mesh = { vao: WebGLVertexArrayObject; count: number; indexed: boolean; mode: number };
export const mesh = (gl: GL, attrs: { size: number; data: Float32Array }[], index?: Uint32Array, mode: number = gl.TRIANGLES): Mesh => {
  const vao = gl.createVertexArray()!;
  gl.bindVertexArray(vao);
  attrs.forEach(({ size, data }, i) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, size, gl.FLOAT, false, 0, 0);
  });
  if (index) {
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
  }
  gl.bindVertexArray(null);
  return { vao, count: index ? index.length : attrs[0].data.length / attrs[0].size, indexed: Boolean(index), mode };
};
export const draw = (gl: GL, m: Mesh) => {
  gl.bindVertexArray(m.vao);
  if (m.indexed) gl.drawElements(m.mode, m.count, gl.UNSIGNED_INT, 0);
  else gl.drawArrays(m.mode, 0, m.count);
  gl.bindVertexArray(null);
};

export const loadBitmap = async (src: string, width?: number, height?: number): Promise<ImageBitmap> => {
  const r = await fetch(src);
  if (!r.ok) throw new Error(`Could not load ${src}`);
  const blob = await r.blob();
  const opts: ImageBitmapOptions = { premultiplyAlpha: "none", colorSpaceConversion: "none" };
  return createImageBitmap(blob, width ? { ...opts, resizeWidth: width, resizeHeight: height ?? width, resizeQuality: "high" } : opts);
};

const smooth = (gl: GL, target: number, wrapS: number) => {
  gl.generateMipmap(target);
  gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(target, gl.TEXTURE_WRAP_S, wrapS);
  gl.texParameteri(target, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
};
export const texture = (gl: GL, img: ImageBitmap | HTMLCanvasElement, format: "rgb" | "r" | "rgba", wrapS: number = gl.CLAMP_TO_EDGE) => {
  const t = gl.createTexture()!;
  const [inner, fmt] = format === "r" ? [gl.R8, gl.RED] : format === "rgb" ? [gl.RGB8, gl.RGB] : [gl.RGBA8, gl.RGBA];
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, inner, fmt, gl.UNSIGNED_BYTE, img);
  smooth(gl, gl.TEXTURE_2D, wrapS);
  if ("close" in img) img.close();
  return t;
};
/** Several square pictures in one texture, loaded one at a time to keep memory low. */
export const textureArray = async (gl: GL, srcs: string[], size: number, format: "rgb" | "r") => {
  const t = gl.createTexture()!;
  const levels = Math.floor(Math.log2(size)) + 1;
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, t);
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY, levels, format === "r" ? gl.R8 : gl.RGB8, size, size, srcs.length);
  for (let i = 0; i < srcs.length; i++) {
    const b = await loadBitmap(srcs[i], size);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, t);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, size, size, 1, format === "r" ? gl.RED : gl.RGB, gl.UNSIGNED_BYTE, b);
    b.close();
  }
  smooth(gl, gl.TEXTURE_2D_ARRAY, gl.CLAMP_TO_EDGE);
  return t;
};

export type Target = { fbo: WebGLFramebuffer; tex: WebGLTexture; w: number; h: number };
export const target = (gl: GL, w: number, h: number): Target => {
  const tex = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const fbo = gl.createFramebuffer()!;
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error("Half-float render targets are not available");
  return { fbo, tex, w, h };
};
/** Multisampled colour and depth, resolved into a plain target after the scene is drawn. */
export const sampledBuffer = (gl: GL, w: number, h: number, samples: number) => {
  const fbo = gl.createFramebuffer()!;
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  for (const [fmt, at] of [[gl.RGBA16F, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT32F, gl.DEPTH_ATTACHMENT]] as const) {
    const rb = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, fmt, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, rb);
  }
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error("Multisampled half-float buffers are not available");
  return fbo;
};
