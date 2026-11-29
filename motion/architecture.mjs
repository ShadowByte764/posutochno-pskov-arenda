
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import makeRibbon from './ribbon.mjs'
import {
  AmbientLight, Color, DirectionalLight, Group, InstancedMesh,
  MeshBasicMaterial, MeshStandardMaterial, Object3D, PerspectiveCamera, PlaneGeometry, PMREMGenerator, PointLight,
  Scene, Vector2, WebGLRenderer
} from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'

gsap.registerPlugin(ScrollTrigger)
const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(value, max))
const mix = (a, b, phase) => a + (b-a) * phase
const ease = p => p*p*(3-2*p)
const desktop = matchMedia('(min-width: 771px)')
const onRails = matchMedia('(min-width:771px) and (min-height: 590px), (max-width:770px) and (min-height:711px)')
const precise = matchMedia('(pointer:fine)')
const chapterNodes = [...document.querySelectorAll('[data-chapter]')]
const hall = document.querySelector('[data-walk-hall]')
const stops = [...document.querySelectorAll('[data-walk-stop]')]
const protectedContent = [...document.querySelectorAll(
  '.entrance-copy > *, .entrance-frame img, .entrance-rail, .walk-heading, .walk-index, .walk-detail, .walk-plane img, ' +
  '.section-top, .trip-filters, .exhibit-nav, .card-image img, .card-body, .city-threshold-photo img, .city-threshold h2, ' +
  '.city-picture img, .city-copy, .story-nav, .map-layout, .voice-index, .voice .review-card, .review-address, ' +
  '.final-copy > *, .inquiry, .faq'
)]
const indexLinks = [...document.querySelectorAll('[data-walk-index]')]
const suspensions = []
const frameModel = new URL('./bronze-portal.glb', import.meta.url)

export function startArchitecture() {
  if (!hall || navigator.connection?.saveData) return
  suspensions.push(...document.querySelectorAll('[data-suspension]'))
  const media = gsap.matchMedia()
  media.add('(prefers-reduced-motion: no-preference)', () => {
    const entrance = chapterNodes[0]
    const walk = chapterNodes[1]
    const art = entrance.querySelector('.entrance-art')
    const front = entrance.querySelector('[data-title=front]')
    const back = entrance.querySelector('[data-title=back]')
    const city = document.querySelector('.city-threshold')
    const cityPhoto = city.querySelector('img')
    const cityCopy = city.querySelector('.city-threshold-copy')
    const final = document.querySelector('.final-threshold')
    const planes = stops.map(stop => stop.querySelector('.walk-plane'))
    const information = stops.map(stop => stop.querySelector('.walk-detail'))
    const positions = []
    const pointer = new Vector2()
    let current = -1
    let scroll = window.scrollY
    let view
    let lenis
    let openingDone = false
    let geometryAllowed = true
    let request = 0
    const motionClass = 'motion-on'
    document.body.classList.add(motionClass)

    function measure() {
      const headerHeight = document.querySelector('.site-header').offsetHeight
      chapterNodes.forEach((node,index) => {
        positions[index] = node.getBoundingClientRect().top + window.scrollY - headerHeight
      })
    }

    function flagCurrent(active) {
      if (current === active) return
      current = active
      for (const [index, stop] of stops.entries()) {
        stop.inert = active !== -1 && active !== index
        if (active === index) indexLinks[index].setAttribute('aria-current','true')
        else indexLinks[index].removeAttribute('aria-current')
      }
    }

    function renderDOM() {
      if (!positions.length) return
      const height = innerHeight
      const introTravel = clamp((scroll-positions[0]) / (height * (desktop.matches ? .59 : .41)))
      const travel = ease(introTravel)
      const parallax = openingDone ? (1-travel) : 0
      art.style.transform = 'translate3d(' + (travel*-8 + pointer.x*parallax*.65) + '%,' + travel*6 + '%,0) scale(' + (1+travel*.32) + ')'
      if (openingDone) {
        front.style.transform = 'translate3d(' + travel*-21 + 'vw,' + travel*-14 + 'vh,0) rotate(-' + travel*9 + 'deg)'
        back.style.transform = 'translate3d(' + travel*32 + 'vw,' + travel*9 + 'vh,0) rotate(' + travel*4 + 'deg)'
      }

      const railTravel = clamp((scroll-positions[1]) / Math.max(1, walk.offsetHeight-walk.querySelector('.walk-stage').offsetHeight))
      const step = railTravel * (stops.length-1)
      if (onRails.matches) {
        flagCurrent(Math.round(step))
        planes.forEach((plane, index) => {
          const offset = index-step
          const n = clamp(offset,-1.8,1.8)
          const far = Math.abs(offset)
          const move = desktop.matches ? 52 : 65
          stops[index].style.zIndex = String(Math.round(80-far*12))
          const edge = Math.max(0, 1-Math.pow(far/1.53,1.7))
          plane.style.visibility = far >= 1.54 ? 'hidden' : ''
          plane.style.opacity = String(Math.min(1,edge*1.38))
          plane.style.transform = 'translate3d(' + n*move + '%,' + n*8 + '%,' + (-150*far) + 'px) rotateY(' + n*-44 + 'deg) rotateZ(' + n*-6 + 'deg)'
          information[index].style.transform = 'translate3d(' + n*-30 + 'px,' + n*22 + 'px,0)'
        })
      } else {
        flagCurrent(-1)
        planes.forEach((plane,index) => {
          plane.removeAttribute('style')
          information[index].removeAttribute('style')
          stops[index].style.zIndex = ''
        })
      }

      const cityProgress = clamp((scroll - positions[3] + height*.56)/(height*1.15))
      const cityTurn = 1-ease(cityProgress)
      cityPhoto.style.transform = 'perspective(1400px) translate3d(' + 4*cityTurn + '%,' + (cityProgress-.5)*3 + '%,0) rotateY(' + cityTurn*-12 + 'deg) scale(' + (1-cityTurn*.10) + ')'
      cityCopy.style.transform = 'translate3d(' + (cityProgress-.5)*-9 + 'vw,' + cityTurn*8 + 'vh,0)'
      const finalProgress = ease(clamp((scroll-positions[6]+height*.78)/height))
      const exit = clamp((positions[6]+final.offsetHeight-scroll-height*.24)/(height*.54))
      if (view) view.opacity(exit)

      const route = chapterNodes.length - 1
      let chapter = 0
      while (chapter < route-1 && scroll + height*.30 >= positions[chapter+1]) chapter++
      const journey = clamp((scroll + height*.30 - positions[chapter]) / Math.max(1, positions[chapter+1]-positions[chapter]))
      view?.draw(chapter + journey + (chapter===route-1 ? finalProgress : 0), pointer, railTravel)
    }

    function onScroll() {
      scroll = window.scrollY
      if (request) return
      request = requestAnimationFrame(() => {
        request = 0
        renderDOM()
      })
    }
    function onRefresh() {
      measure()
      onScroll()
      view?.resize()
    }
    function move(event) {
      if (event.pointerType === 'mouse' && precise.matches) {
        pointer.set(event.clientX/innerWidth*2-1, 1-event.clientY/innerHeight*2)
        onScroll()
      }
    }
    function seek(index, immediate = false) {
      const progress = clamp(index/(stops.length-1))
      const target = positions[1] + progress * (walk.offsetHeight-walk.querySelector('.walk-stage').offsetHeight)
      if (lenis) lenis.scrollTo(target, { immediate, lock:false })
      else window.scrollTo({ top:target, behavior:immediate ? 'instant' : 'smooth' })
    }
    let startTouch
    let swipedAt = -1000
    function touchStart(event) {
      startTouch = [event.touches[0].clientX,event.touches[0].clientY]
    }
    function touchEnd(event) {
      if (!startTouch || !onRails.matches || current < 0) return
      const {clientX,clientY} = event.changedTouches[0]
      const distance = clientX-startTouch[0]
      const vertical = clientY-startTouch[1]
      startTouch = undefined
      if (Math.abs(distance)<42 || Math.abs(distance)<Math.abs(vertical)*1.35) return
      swipedAt = performance.now()
      seek(current + (distance<0 ? 1 : -1))
    }
    function cancelTouch() { startTouch = undefined }
    function preventSwipedClick(event) {
      if (performance.now()-swipedAt < 350) {
        event.preventDefault()
        event.stopPropagation()
      }
    }
    function horizontalWheel(event) {
      const offset = event.shiftKey ? (event.deltaX || event.deltaY) : event.deltaX
      if (!onRails.matches || event.ctrlKey || current < 0 || !offset || (!event.shiftKey && Math.abs(offset)<Math.abs(event.deltaY)*1.5)) return
      event.preventDefault()
      const span = Math.max(1,walk.offsetHeight-walk.querySelector('.walk-stage').offsetHeight)
      const incremental = (scroll-positions[1]+offset*(event.deltaMode === 1 ? 25 : 1.8))/span
      seek(incremental*(stops.length-1),true)
    }
    function reveal(event) {
      const jump = event.target.closest('[data-walk-index]')
      if (!jump || !onRails.matches || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      seek(Number(jump.dataset.walkIndex))
    }

    if (precise.matches) {
      lenis = new Lenis({ lerp:.13, stopInertiaOnNavigate:true, autoRaf:true, prevent: node => Boolean(node.closest?.('dialog,.leaflet-container')) })
      lenis.on('scroll', ScrollTrigger.update)
    }
    const trigger = ScrollTrigger.create({ trigger:entrance, start:'top top', end:() => ScrollTrigger.maxScroll(window), onUpdate:onScroll, onRefresh })
    indexLinks[0].parentElement.addEventListener('click',reveal)
    hall.addEventListener('touchstart',touchStart,{ passive:true })
    hall.addEventListener('touchend',touchEnd,{ passive:true })
    hall.addEventListener('touchcancel',cancelTouch,{ passive:true })
    hall.addEventListener('click',preventSwipedClick,true)
    hall.addEventListener('wheel',horizontalWheel,{ passive:false })
    onRails.addEventListener('change',onRefresh)
    window.addEventListener('pointermove',move,{ passive:true })
    window.addEventListener('focusin',onScroll)
    window.addEventListener('resize',onRefresh,{ passive:true })
    // The booking button and description are immediately usable during the reveal.
    if (scroll < 20) {
      gsap.fromTo([front,back], { xPercent:-11, rotationX:24 }, {
        xPercent:0, rotationX:0, duration:.78, stagger:.10, ease:'power4.out',
        onComplete() { gsap.set([front,back],{ clearProps:'transform' }); openingDone = true; onScroll() }
      })
      gsap.fromTo(entrance.querySelector('.entrance-frame'), { rotateY:-24, xPercent:11 }, { rotateY:0, xPercent:0, duration:1.18, ease:'power3.out', clearProps:'transform' })
    } else openingDone = true
    onRefresh()
    const launch = window.setTimeout(async () => {
      if (!geometryAllowed) return
      try {
        const next = await renderArchitecture(document.querySelector('[data-architecture]'))
        if (geometryAllowed) {
          view = next
          onRefresh()
        } else next?.dispose()
      } catch {
        // The DOM stages have the same content and remain fully interactive.
      }
    }, 140)

    return () => {
      geometryAllowed = false
      clearTimeout(launch)
      cancelAnimationFrame(request)
      view?.dispose()
      trigger.kill()
      lenis?.destroy()
      indexLinks[0].parentElement.removeEventListener('click',reveal)
      hall.removeEventListener('touchstart',touchStart)
      hall.removeEventListener('touchend',touchEnd)
      hall.removeEventListener('touchcancel',cancelTouch)
      hall.removeEventListener('click',preventSwipedClick,true)
      hall.removeEventListener('wheel',horizontalWheel)
      onRails.removeEventListener('change',onRefresh)
      window.removeEventListener('pointermove',move)
      window.removeEventListener('focusin',onScroll)
      window.removeEventListener('resize',onRefresh)
      document.body.classList.remove(motionClass)
      art.removeAttribute('style')
      cityPhoto.removeAttribute('style')
      cityCopy.removeAttribute('style')
      front.removeAttribute('style')
      back.removeAttribute('style')
      flagCurrent(-1)
      planes.forEach((plane,index) => {
        plane.removeAttribute('style')
        information[index].removeAttribute('style')
        stops[index].style.zIndex = ''
      })
    }
  })
}

const grade = {
  uniforms: { tDiffuse: { value:null }, texel:{ value:new Vector2(1,1) } },
  vertexShader:'varying vec2 uv2; void main(){uv2=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`
    uniform sampler2D tDiffuse;
    uniform vec2 texel;
    varying vec2 uv2;
    void main() {
      vec4 base = texture2D(tDiffuse,uv2);
      vec2 step = texel*2.;
      vec3 spill = texture2D(tDiffuse,uv2+step).rgb + texture2D(tDiffuse,uv2-step).rgb;
      spill += texture2D(tDiffuse,uv2+vec2(step.x,-step.y)).rgb+texture2D(tDiffuse,uv2+vec2(-step.x,step.y)).rgb;
      spill = max(spill*.25-.30,0.)*.24;
      vec3 rgb = base.rgb + spill*vec3(1.,.63,.33);
      gl_FragColor = vec4(rgb, clamp(base.a + max(spill.r,max(spill.g,spill.b))*.6,0.,1.));
      #include <colorspace_fragment>
    }`
}

// Seven stations share the same camera, model, lights and a deforming bronze seam.
const stations = [
  [5.18, .10, .25, -.33, 1.23, .89, 0, 0, 9.8],
  [4.4, -.30, 1.8, -.82, 1.63, .65, .52, .13, 9.3],
  [-5.2, -.70, .20, .91, 1.10, .40, -.30, -.08, 9.9],
  [5.2, .11, .20, -.43, 1.20, 1.10, .35, .15, 9.9],
  [5.3, -.88, -.55, -.90, .91, .60, .14, -.17, 10.2],
  [-5.3, -.45, -.18, .83, 1.18, .64, .10, .23, 9.8],
  [0, -.18, .16, 0, 1.47, 1.2, 0, .0, 9.6],
  [0, -.78, .70, -.08, 1.72, 1.3, 0, -.10, 9.1]
]

function protectReading(camera,canvas) {
  const distance = .155
  const geometry = new PlaneGeometry(1,1)
  const material = new MeshBasicMaterial({ colorWrite:false, depthWrite:true })
  const mask = new InstancedMesh(geometry,material,protectedContent.length)
  const cell = new Object3D()
  mask.renderOrder = -50
  mask.frustumCulled = false
  camera.add(mask)
  function draw() {
    const viewport = canvas.getBoundingClientRect()
    const height = 2*Math.tan(camera.fov*Math.PI/360)*distance
    const width = height*camera.aspect
    let count = 0
    for (const node of protectedContent) {
      if (node.closest('[hidden]') || (node.closest('[inert]') && !node.matches('.walk-plane img'))) continue
      if (node.checkVisibility && !node.checkVisibility({ opacityProperty:true, visibilityProperty:true })) continue
      const bounds = node.getBoundingClientRect()
      if (!bounds.width || !bounds.height || bounds.bottom < viewport.top || bounds.top > viewport.bottom ||
          bounds.right < viewport.left || bounds.left > viewport.right) continue
      let w = bounds.width
      let h = bounds.height
      if (node instanceof HTMLImageElement && node.naturalWidth) {
        const fit = Math.min(w/node.naturalWidth,h/node.naturalHeight)
        w = node.naturalWidth*fit
        h = node.naturalHeight*fit
      }
      const x = (bounds.left+bounds.width*.5-viewport.left)/viewport.width-.5
      const y = .5-(bounds.top+bounds.height*.5-viewport.top)/viewport.height
      cell.position.set(x*width,y*height,-distance)
      cell.scale.set((w+10)/viewport.width*width,(h+10)/viewport.height*height,1)
      cell.updateMatrix()
      mask.setMatrixAt(count++,cell.matrix)
    }
    mask.count = count
    mask.instanceMatrix.needsUpdate = true
  }
  return {draw,dispose() { mask.dispose();geometry.dispose();material.dispose() }}
}

function suspensionAt(canvas) {
  const viewport = canvas.getBoundingClientRect()
  const coordinates = [0,0,0,0]
  let sum = 0
  for (const item of suspensions) {
    if (item.closest('[hidden],[inert]')) continue
    const bounds = item.getBoundingClientRect()
    const visible = Math.min(bounds.bottom,viewport.bottom)-Math.max(bounds.top,viewport.top)
    if (visible < viewport.height*.13 || !bounds.width) continue
    const distance = Math.abs((bounds.top+bounds.bottom-viewport.top-viewport.bottom)*.5)
    const weight = Math.pow(clamp(1-distance/(viewport.height*.73)),3) * clamp(visible/(viewport.height*.44))
    const l = (bounds.left-viewport.left)/viewport.width*2-1
    const r = (bounds.right-viewport.left)/viewport.width*2-1
    const t = 1-(bounds.top-viewport.top)/viewport.height*2
    const b = 1-(bounds.bottom-viewport.top)/viewport.height*2
    for (const [i,value] of [l,r,t,b].entries()) coordinates[i] += value*weight
    sum += weight
  }
  if (!sum) return null
  return { coordinates:coordinates.map(value=>clamp(value/sum,-1.16,1.16)), weight:clamp(sum*1.2) }
}

async function renderArchitecture(canvas) {
  const context = canvas.getContext('webgl2', { alpha:true, antialias:false, powerPreference:'high-performance', premultipliedAlpha:true })
  if (!context) return null
  const renderer = new WebGLRenderer({ canvas, context, alpha:true })
  renderer.setClearColor(0x000000, 0)
  let model
  try {
    model = (await new GLTFLoader().loadAsync(frameModel.href)).scene
  } catch {
    renderer.dispose()
    return null
  }
  const scene = new Scene()
  const environmentScene = new RoomEnvironment()
  const pmrem = new PMREMGenerator(renderer)
  const reflections = pmrem.fromScene(environmentScene,.07)
  environmentScene.dispose()
  pmrem.dispose()
  scene.environment = reflections.texture
  scene.environmentIntensity = .79
  const camera = new PerspectiveCamera(37, 1, .1, 70)
  scene.add(camera)
  const masks = protectReading(camera,canvas)
  const bronze = new Group()
  bronze.add(model)
  scene.add(bronze)
  const sun = new DirectionalLight(0xffd9ad, 2.35)
  sun.position.set(-3, 4, 2)
  const fill = new DirectionalLight(0xd1b8a6, 1.36)
  fill.position.set(5, 2, -4)
  const light = new PointLight(0xffaf63, 27, 10, 2)
  scene.add(sun,fill,light,new AmbientLight(0xfbd5b1, 1.25))

  const jamb = model.getObjectByName('GEO-Outer_jamb') || model.children.find(node => node.name.includes('Outer'))
  const echoMaterial = new MeshStandardMaterial({ color:new Color('#76513b'), emissive:new Color('#24140b'), roughness:.47, metalness:.32, transparent:true, opacity:.38 })
  const rings = new InstancedMesh(jamb.geometry, echoMaterial, 7)
  const pose = new Object3D()
  rings.frustumCulled = false
  scene.add(rings)

  const ribbon = makeRibbon()
  scene.add(ribbon.mesh)

  const gpuInfo = context.getExtension('WEBGL_debug_renderer_info')
  const gpu = gpuInfo ? context.getParameter(gpuInfo.UNMASKED_RENDERER_WEBGL) : ''
  const economical = /swiftshader|llvmpipe|software rasterizer|microsoft basic render/i.test(gpu)
    || (navigator.deviceMemory && navigator.deviceMemory <= 2)
  const composer = desktop.matches && !economical ? new EffectComposer(renderer) : null
  const gradePass = composer ? new ShaderPass(grade) : null
  const scenePass = composer ? new RenderPass(scene,camera) : null
  if (composer) {
    composer.addPass(scenePass)
    composer.addPass(gradePass)
  }

  let ratio
  let ticks = 0
  let renderAverage = 0
  let lost = false
  function resize() {
    const width = canvas.clientWidth || innerWidth
    const height = canvas.clientHeight || innerHeight
    ratio ??= Math.min(devicePixelRatio,economical ? .68 : (desktop.matches ? 1.22 : .84))
    renderer.setPixelRatio(ratio)
    renderer.setSize(width,height,false)
    camera.aspect = width/height
    camera.updateProjectionMatrix()
    if (composer) {
      composer.setPixelRatio(ratio)
      composer.setSize(width,height)
      gradePass.uniforms.texel.value.set(1/(width*ratio),1/(height*ratio))
    }
  }
  function draw(travel,pointer,walkProgress) {
    if (lost || document.hidden) return
    const start = performance.now()
    const stage = Math.min(stations.length-2,Math.floor(travel))
    const phase = ease(clamp(travel-stage))
    const [x,y,z,turn,scale,lightGain,cameraX,cameraY,cameraZ] = stations[stage].map((value,index)=>mix(value,stations[stage+1][index],phase))
    const wide = desktop.matches
    const small = wide ? 1 : .38
    const chapterOpacity = wide ? Math.pow(Math.max(0,1-Math.abs(travel-3.10)*1.55),2) : 0
    bronze.visible = chapterOpacity > .37
    rings.visible = bronze.visible
    let tracked = x * small
    if (stage === 1) tracked += Math.sin(walkProgress*Math.PI*3)*1.14*small
    bronze.position.set(tracked+.98,y+.54,z-1.3)
    bronze.rotation.set(-.035*Math.sin(travel*1.9),turn+pointer.x*.09,.085*Math.sin(travel*1.65))
    bronze.scale.setScalar(scale*.79)
    camera.position.set(cameraX+pointer.x*.19,cameraY+pointer.y*.12,cameraZ)
    camera.lookAt(0,0,0)
    light.position.set(tracked + pointer.x*1.9,y+1.9+pointer.y,2.15)
    light.intensity = 12 * lightGain
    const emphasis = 1 - Math.pow(Math.sin(travel*1.11),4)*.7
    for (let i=0; i<rings.count; i++) {
      const d = (i+1)/rings.count
      pose.position.set(tracked*.82+d*3.6*Math.sin(travel*.92), y*.68+d*.12, z-d*5.85)
      pose.rotation.set(0,turn*.8+d*.2,bronze.rotation.z+d*.10)
      pose.scale.setScalar(scale*small*(.90-d*.14))
      pose.updateMatrix()
      rings.setMatrixAt(i,pose.matrix)
    }
    rings.instanceMatrix.needsUpdate = true
    echoMaterial.opacity = .085*emphasis*chapterOpacity
    camera.updateMatrixWorld()
    ribbon.draw(camera,travel,pointer,wide,walkProgress,suspensionAt(canvas))
    masks.draw()
    if (composer) composer.render()
    else renderer.render(scene,camera)
    renderAverage = renderAverage*.9 + (performance.now()-start)*.1
    if (++ticks%40===0 && renderAverage>9 && ratio>.67) {
      ratio = Math.max(.67,ratio*.84)
      resize()
    }
  }
  function recover(event) {
    event.preventDefault()
    lost = true
    canvas.hidden = true
  }
  function restore() {
    lost = false
    canvas.hidden = false
    window.dispatchEvent(new Event('resize'))
  }
  function dispose() {
    canvas.hidden = true
    canvas.removeAttribute('style')
    canvas.removeEventListener('webglcontextlost',recover)
    canvas.removeEventListener('webglcontextrestored',restore)
    model.traverse(node => {
      if (!node.isMesh) return
      node.geometry.dispose()
      node.material.dispose()
    })
    rings.dispose()
    echoMaterial.dispose()
    reflections.dispose()
    ribbon.dispose()
    masks.dispose()
    gradePass?.dispose()
    composer?.dispose()
    renderer.dispose()
  }
  canvas.addEventListener('webglcontextlost',recover)
  canvas.addEventListener('webglcontextrestored',restore)
  canvas.hidden = false
  resize()
  return { draw, resize, dispose, opacity(value) { canvas.style.opacity = value } }
}
