import {
  ACESFilmicToneMapping, AmbientLight, Color, DirectionalLight, FogExp2,
  HemisphereLight, PCFShadowMap, MathUtils, Mesh, OrthographicCamera, PerspectiveCamera,
  PlaneGeometry, PointLight, Scene, ShaderMaterial, SRGBColorSpace, Texture, Vector2, WebGLRenderer
} from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const clamp = MathUtils.clamp
const mix = MathUtils.lerp
const reduced = matchMedia('(prefers-reduced-motion: reduce)')

async function room(stage) {
  const canvas = stage.querySelector('[data-room]')
  const compact = matchMedia('(max-width: 700px)')
  const context = canvas.getContext('webgl2', { powerPreference:'high-performance', antialias:false })
  if (!context) return
  const gpuInfo = context.getExtension('WEBGL_debug_renderer_info')
  const gpu = gpuInfo ? context.getParameter(gpuInfo.UNMASKED_RENDERER_WEBGL) : ''
  const economical = /swiftshader|llvmpipe|software rasterizer|microsoft basic render/i.test(gpu)
    || (navigator.deviceMemory && navigator.deviceMemory <= 2)
  const model = await new GLTFLoader().loadAsync(new URL('blue-hour.glb', import.meta.url).href)
  if (reduced.matches || stage.getBoundingClientRect().bottom <= 0) return
  const scene = new Scene()
  const camera = new PerspectiveCamera(42, 1, .1, 48)
  scene.background = new Color('#263745')
  scene.fog = new FogExp2('#485e73', .019)
  scene.add(model.scene, new HemisphereLight('#aecaff', '#523e36', economical ? 2.7 : 1.4))
  if (!economical) scene.add(new AmbientLight('#a5b5ce', .30))
  const key = new DirectionalLight('#b9d8ff', 2.1)
  key.position.set(2.2, 4.4, -3.8)
  key.target.position.set(2, .6, -1.8)
  if (!economical) scene.add(key, key.target)
  const roomLight = new DirectionalLight('#f9e4d6', 1.05)
  roomLight.position.set(3, 4.15, .8)
  roomLight.target.position.set(1.8, .15, -1.5)
  roomLight.castShadow = true
  roomLight.shadow.mapSize.set(512,512)
  Object.assign(roomLight.shadow.camera, {left:-4.8,right:4.8,top:4.8,bottom:-4.8,near:.1,far:12})
  roomLight.shadow.normalBias = .035
  if (!economical) scene.add(roomLight, roomLight.target)
  model.scene.traverse(object => {
    if (!object.isMesh) return
    const finish = object.material.name
    object.castShadow = /Walnut|Oatmeal|velvet|wool|ceramic|leaf|glass/.test(finish)
    object.receiveShadow = !/sky|haze|Silhouettes|River/.test(finish)
    if (finish === 'Twilight haze') object.visible = false
  })
  const [sky, water] = horizon()
  scene.add(sky, water)
  const fill = new PointLight('#c8dfff', 38, 13)
  fill.position.set(1.4, 3.05, 1)
  const amber = new PointLight('#ffb275', 13, 6)
  amber.position.set(4.42, 1.58, -2.19)
  scene.add(fill, amber)

  const renderer = new WebGLRenderer({ canvas, context })
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = .9
  renderer.shadowMap.enabled = !economical
  renderer.shadowMap.type = PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  let quality = economical ? .59 : Math.min(devicePixelRatio || 1, compact.matches ? 1 : 1.35)
  let pointerX = 0
  let pointerY = 0
  let x = 0
  let y = 0
  let progress = 0
  let draw = 0
  let slowFrames = 0
  let last = 0
  let visible = true
  let lost = false
  let awake = false
  const opening = stage.closest('.opening')
  const started = performance.now()

  function resize() {
    camera.aspect = stage.clientWidth / stage.clientHeight
    camera.fov = camera.aspect < .95 ? 52 : 2 * Math.atan(Math.tan(35 * Math.PI / 180) / camera.aspect) * 180 / Math.PI
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(quality)
    renderer.setSize(stage.clientWidth, stage.clientHeight, false)
    schedule()
  }

  function schedule() {
    if (!draw && visible && !lost && !document.hidden && !reduced.matches) draw = requestAnimationFrame(render)
  }

  function render(now) {
    draw = 0
    if (!visible || lost || document.hidden || reduced.matches) return
    const range = Math.max(1, opening.offsetHeight - stage.offsetHeight)
    const displacement = stage.getBoundingClientRect().top - opening.getBoundingClientRect().top
    const target = clamp(displacement / range, 0, 1)
    const dt = last ? clamp(now-last, 5, 100) : 16.7
    const follow = 1 - Math.exp(-dt / 155)
    progress = mix(progress, target, follow)
    x = mix(x, pointerX, follow * .76)
    y = mix(y, pointerY, follow * .76)
    const arrival = 1 - Math.pow(1 - clamp((now-started)/1750, 0, 1), 3)
    const moving = arrival < 1 || Math.abs(x-pointerX) + Math.abs(y-pointerY) + Math.abs(progress-target) > .001
    const tight = compact.matches
    camera.position.set((tight ? 1.68 : -1.25) + arrival*.20 + progress*(tight ? .14 : 2.34) + x*.19,
      1.74 + .27*progress + y*.085, 6.15 - arrival*.30 - progress*(tight ? 1.6 : 3.1))
    camera.lookAt((tight ? 2.35 : .36) + (tight ? .16 : 2.48)*progress + x*.43,
      1.88 + .81*progress - y*.14, -3.58)
    fill.position.x = 1.4 + x*.9
    fill.intensity = 37 + y*6 + progress*10
    stage.style.setProperty('--travel', progress.toFixed(3))
    stage.style.setProperty('--light-shift', (50+x*14).toFixed(1) + '%')
    water.morphTargetInfluences[0] = progress
    water.material.uniforms.travel.value = progress
    sky.material.uniforms.travel.value = progress
    renderer.render(scene, camera)
    if (!awake) {
      awake = true
      canvas.hidden = false
      stage.classList.add('room-live')
    }
    if (last && now-last > 26) slowFrames++
    else slowFrames = Math.max(0, slowFrames-1)
    if (slowFrames >= 3 && quality > .46) {
      quality = Math.max(.46, quality*.80)
      slowFrames = 0
      resize()
    }
    last = moving ? now : 0
    if (moving) schedule()
  }

  new ResizeObserver(resize).observe(stage)
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    schedule()
  }).observe(stage)
  stage.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse') return
    const rect = stage.getBoundingClientRect()
    pointerX = (event.clientX-rect.left)/rect.width - .5
    pointerY = (event.clientY-rect.top)/rect.height - .5
    schedule()
  }, { passive: true })
  stage.addEventListener('pointerleave', () => { pointerX = pointerY = 0; schedule() })
  window.addEventListener('scroll', schedule, { passive: true })
  document.addEventListener('visibilitychange', schedule)
  reduced.addEventListener('change', () => {
    canvas.hidden = reduced.matches || !awake
    stage.classList.toggle('room-live', awake && !reduced.matches)
    if (reduced.matches) stage.style.removeProperty('--travel')
    schedule()
  })
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault()
    lost = true
    awake = false
    canvas.hidden = true
    stage.classList.remove('room-live')
  })
  canvas.addEventListener('webglcontextrestored', () => { lost = false; renderer.shadowMap.needsUpdate = true; resize() })
  resize()
}

function horizon() {
  const vertex = `
    varying vec2 field;
    #include <morphtarget_pars_vertex>
    void main() {
      field = uv;
      #include <begin_vertex>
      #include <morphinstance_vertex>
      #include <morphtarget_vertex>
      gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.0);
    }`
  const skyPaint = new ShaderMaterial({
    uniforms: { travel: { value: 0 } }, vertexShader: vertex,
    fragmentShader: `
      uniform float travel;
      varying vec2 field;
      void main() {
        vec2 p = field;
        float line = exp(-pow((p.y - .12) * 7., 2.));
        vec3 color = mix(vec3(.45,.26,.23), vec3(.09,.19,.36), smoothstep(.05,.44,p.y));
        float ribbons = sin(p.x*25.+p.y*44.)*.42 + sin(p.x*46.-p.y*63.)*.17;
        float clouds = smoothstep(.17,.42,ribbons) * exp(-pow((p.y-.25)*8.,2.));
        color += vec3(.36,.23,.12) * (line*.26 + clouds*.25)*(1.+travel*.30);
        gl_FragColor = vec4(color,1.);
        #include <colorspace_fragment>
      }`
  })
  const sky = new Mesh(new PlaneGeometry(27, 14), skyPaint)
  sky.position.set(2, 5.4, -11.86)
  const geometry = new PlaneGeometry(21, 3.5, 36, 8)
  const swell = geometry.attributes.position.clone()
  for (let i = 0; i < swell.count; i++) {
    const x = swell.getX(i)
    const y = swell.getY(i)
    swell.setZ(i, Math.sin(x*1.1+y*2.9)*.055 + Math.sin(y*4.2)*.04)
  }
  geometry.morphAttributes.position = [swell]
  const water = new Mesh(geometry, new ShaderMaterial({
    uniforms: { travel: { value: 0 } }, vertexShader: vertex,
    fragmentShader: `
      uniform float travel;
      varying vec2 field;
      void main() {
        float ripples = max(0., sin(field.y*102.+sin(field.x*46.)*2.+travel*4.));
        float streak = exp(-pow((field.x-.54)*8.,2.));
        vec3 color = mix(vec3(.06,.12,.19),vec3(.16,.22,.27),field.y);
        gl_FragColor = vec4(color+vec3(.32,.17,.10)*ripples*streak*.37,1.);
        #include <colorspace_fragment>
      }`
  }))
  water.rotation.x = -Math.PI / 2
  water.position.set(2, -.255, -8.32)
  return [sky, water]
}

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

export { room, transitionPhoto }
