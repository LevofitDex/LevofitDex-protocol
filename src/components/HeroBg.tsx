import { useEffect, useRef } from 'react'
import { reduced } from './Motion'

const VERT = `#version 300 es
in vec2 p; out vec2 uv;
void main(){ uv = p*.5+.5; gl_Position = vec4(p,0.,1.); }`

// Levofit's own field: domain-warped contour lines. One accent iso-line (the "waterline") drifts with time.
const FRAG = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform vec2 res; uniform float t; uniform vec2 m; uniform float mi;
vec3 hash3(vec2 p){ vec3 q=vec3(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)),dot(p,vec2(419.2,371.9))); return fract(sin(q)*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  float a=hash3(i).x,b=hash3(i+vec2(1,0)).x,c=hash3(i+vec2(0,1)).x,d=hash3(i+vec2(1,1)).x;
  return mix(mix(a,b,f.x),mix(c,d,f.x),f.y); }
float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*noise(p); p=p*2.03+vec2(7.1,3.7); a*=.5; } return s; }
void main(){
  vec2 q = (gl_FragCoord.xy - .5*res)/min(res.x,res.y);
  vec2 d = q - (m-.5)*vec2(res.x/res.y,1.);
  q += mi * d * exp(-dot(d,d)*7.) * .12;            // soft lens under the pointer
  vec2 w = q*1.6 + vec2(0., t*.02);
  float f = fbm(w + 1.4*vec2(fbm(w+t*.03), fbm(w+5.2-t*.025)));
  float lv = f*14.;
  float line = abs(fract(lv)-.5);
  float aa = fwidth(lv);
  float ink = 1. - smoothstep(.0, aa*1.4+.012, line);
  float band = floor(lv);
  float water = step(abs(band - (7. + 2.*sin(t*.05))), .5);   // the accent contour
  vec3 grey = vec3(.62,.62,.64);
  vec3 blue = vec3(.165,.333,.992);
  vec3 col = mix(grey*.55, blue, water);
  float vig = smoothstep(1.35, .25, length(uv-.5)*1.6);
  float fadeY = smoothstep(0., .22, uv.y) * smoothstep(1., .72, uv.y);
  float a = ink * mix(.16, .85, water) * vig * (.4+.6*fadeY);
  float grain = (hash3(gl_FragCoord.xy+t).x-.5)*.018;
  o = vec4(col*a + grain*a, a);
}`

/** WebGL2 contour field. Adaptive quality, pauses off-screen / hidden, one static frame when motion is reduced. */
export default function HeroBg() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const cv = ref.current
    if (!cv) return
    const gl = cv.getContext('webgl2', { premultipliedAlpha: true, antialias: false, alpha: true })
    if (!gl) return // CSS gradient behind the canvas stays as the fallback

    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!
      gl.shaderSource(s, src)
      gl.compileShader(s)
      return s
    }
    const pr = gl.createProgram()!
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT))
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG))
    gl.linkProgram(pr)
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return
    gl.useProgram(pr)
    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(pr, 'p')
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
    const uRes = gl.getUniformLocation(pr, 'res')
    const uT = gl.getUniformLocation(pr, 't')
    const uM = gl.getUniformLocation(pr, 'm')
    const uMi = gl.getUniformLocation(pr, 'mi')
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)

    let dprCap = Math.min(2, window.devicePixelRatio || 1)
    let raf = 0
    let visible = true
    let last = performance.now()
    let slow = 0
    let mx = 0.5
    let my = 0.5
    let sx = 0.5
    let sy = 0.5
    let mi = 0
    const still = reduced()

    const resize = () => {
      const r = cv.getBoundingClientRect()
      const w = Math.max(1, Math.round(r.width * dprCap))
      const h = Math.max(1, Math.round(r.height * dprCap))
      if (cv.width !== w || cv.height !== h) {
        cv.width = w
        cv.height = h
      }
      gl.viewport(0, 0, w, h)
    }
    const draw = (now: number) => {
      raf = 0
      resize()
      sx += (mx - sx) * 0.06
      sy += (my - sy) * 0.06
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniform2f(uRes, cv.width, cv.height)
      gl.uniform1f(uT, still ? 12 : now / 1000)
      gl.uniform2f(uM, sx, sy)
      gl.uniform1f(uMi, mi)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      // adaptive quality: drop the pixel ratio when frames stay slow
      const dt = now - last
      last = now
      slow = dt > 24 ? slow + 1 : Math.max(0, slow - 1)
      if (slow > 40 && dprCap > 1) {
        dprCap = 1
        slow = 0
      }
      if (!still && visible && !document.hidden) raf = requestAnimationFrame(draw)
    }
    const kick = () => {
      if (!raf && !still && visible && !document.hidden) raf = requestAnimationFrame(draw)
    }
    const onMove = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect()
      mx = (e.clientX - r.left) / r.width
      my = 1 - (e.clientY - r.top) / r.height
      mi = 1
    }
    const onLeave = () => {
      mi = 0
    }
    const io = new IntersectionObserver(([en]) => {
      visible = en.isIntersecting
      kick()
    })
    io.observe(cv)
    const ro = new ResizeObserver(() => {
      if (still) requestAnimationFrame(draw)
    })
    ro.observe(cv)
    document.addEventListener('visibilitychange', kick)
    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('pointerleave', onLeave)
    raf = requestAnimationFrame(draw)

    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      ro.disconnect()
      document.removeEventListener('visibilitychange', kick)
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerleave', onLeave)
    }
  }, [])

  return <canvas ref={ref} className="hero-gl" aria-hidden="true" />
}
