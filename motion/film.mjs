import {
  MathUtils, Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial,
  SRGBColorSpace, Texture, Vector2, WebGLRenderer
} from 'three'

const clamp = MathUtils.clamp
const reduced = matchMedia('(prefers-reduced-motion: reduce)')

const fragment = `
uniform sampler2D beforePhoto;
uniform sampler2D afterPhoto;
uniform vec2 beforeScale;
uniform vec2 afterScale;
uniform float phase;
uniform float direction;
uniform float keepWhole;
varying vec2 filmUv;

vec4 frame(sampler2D photo, vec2 scale, vec2 uv) {
  vec2 p = (uv - .5) * scale + .5;
  float inside = step(0.,p.x)*step(0.,p.y)*step(p.x,1.)*step(p.y,1.);
  vec4 source = texture2D(photo,clamp(p, 0., 1.));
  return vec4(source.rgb, mix(1.,inside,keepWhole));
}
void main() {
  vec2 uv = filmUv;
  float x = mix(uv.x,1.-uv.x,step(direction,0.));
  float wave = sin(uv.y * 9. + phase*4.)*.09 + sin(uv.y*20. - phase*7.)*.029;
  float mask = smoothstep(-.16,.16,phase*1.50-.25-x+wave);
  float bend = sin(phase*3.141593) * exp(-8.*abs(phase*1.5-.25-x+wave));
  vec2 offset = vec2(direction * bend * (.026 + .025*sin(uv.y*15.)), bend * .029*sin(uv.x*13.));
  vec4 a = frame(beforePhoto,beforeScale,uv+offset);
  vec4 b = frame(afterPhoto,afterScale,uv-offset);
  gl_FragColor = mix(a,b,mask);
  #include <colorspace_fragment>
}`

let projection
let stopProjection

function photoProjection() {
  const canvas = document.createElement('canvas')
  canvas.className = 'projection'
  canvas.setAttribute('aria-hidden', 'true')
  const context = canvas.getContext('webgl2', { alpha:true, powerPreference:'low-power', antialias:false, premultipliedAlpha:false })
  if (!context) return null
  const renderer = new WebGLRenderer({ canvas, context, alpha:true, premultipliedAlpha:false })
  const uniforms = {
    beforePhoto: { value: null }, afterPhoto: { value: null },
    beforeScale: { value: new Vector2() }, afterScale: { value: new Vector2() },
    phase: { value: 0 }, direction: { value: 1 }, keepWhole: { value: 0 }
  }
  const material = new ShaderMaterial({
    uniforms, transparent: true, depthTest: false,
    vertexShader: 'varying vec2 filmUv; void main() { filmUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: fragment
  })
  const scene = new Scene()
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 2)
  scene.add(new Mesh(new PlaneGeometry(2, 2), material))
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault()
    stopProjection?.()
  })
  return { canvas, renderer, uniforms, scene, camera }
}

function pictureTexture(img) {
  const texture = new Texture(img)
  texture.colorSpace = SRGBColorSpace
  texture.needsUpdate = true
  return texture
}

function transitionPhoto({ host, oldImage, newImage, direction, contain }) {
  if (reduced.matches || !host.clientWidth || !host.clientHeight) return false
  stopProjection?.()
  try {
    if (projection === undefined) projection = photoProjection()
    if (!projection) return false
    const { canvas, renderer, uniforms, scene, camera } = projection
    if (renderer.getContext().isContextLost()) return false
    const outgoing = pictureTexture(oldImage)
    const incoming = pictureTexture(newImage)
    const width = host.clientWidth
    const height = host.clientHeight
    const fit = img => {
      const ratio = (width/height) / (img.naturalWidth/img.naturalHeight)
      return contain ? [Math.max(1,ratio), Math.max(1,1/ratio)] : [Math.min(1,ratio), Math.min(1,1/ratio)]
    }
    uniforms.beforePhoto.value = outgoing
    uniforms.afterPhoto.value = incoming
    uniforms.beforeScale.value.set(...fit(oldImage))
    uniforms.afterScale.value.set(...fit(newImage))
    uniforms.direction.value = direction
    uniforms.keepWhole.value = Number(contain)
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25))
    renderer.setSize(width, height, false)
    const start = performance.now()
    let request
    const stop = () => {
      cancelAnimationFrame(request)
      canvas.remove()
      outgoing.dispose()
      incoming.dispose()
      stopProjection = undefined
    }
    function render(now) {
      if (reduced.matches || !host.isConnected || !host.clientWidth) return stop()
      const t = clamp((now-start)/620,0,1)
      uniforms.phase.value = t*t*(3-2*t)
      renderer.render(scene, camera)
      if (t === 1) stop()
      else request = requestAnimationFrame(render)
    }
    host.append(canvas)
    stopProjection = stop
    render(start)
    return true
  } catch {
    stopProjection?.()
    return false
  }
}

export { transitionPhoto }
