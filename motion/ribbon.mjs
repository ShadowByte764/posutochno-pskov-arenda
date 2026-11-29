import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'

import {
  BoxGeometry, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, CylinderGeometry, DynamicDrawUsage,
  ExtrudeGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, Object3D, Path, Shape, ShaderMaterial, Vector3
} from 'three'

const segments = 105
const profile = 10
const shader = {
  vertexShader: `
    varying vec3 surface;
    varying vec3 worldPosition;
    varying vec2 strip;
    void main() {
      vec4 p = vec4(position,1.);
      vec3 n = normal;
      #ifdef USE_INSTANCING
        p = instanceMatrix * p;
        n = mat3(instanceMatrix) * n;
      #endif
      surface = normalize(mat3(modelMatrix) * n);
      worldPosition = (modelMatrix * p).xyz;
      strip = uv;
      gl_Position = projectionMatrix * viewMatrix * vec4(worldPosition,1.);
    }`,
  fragmentShader: `
    uniform vec2 pointer;
    uniform float route;
    uniform vec3 base;
    uniform float metal;
    varying vec3 surface;
    varying vec3 worldPosition;
    varying vec2 strip;
    void main() {
      vec3 normal = normalize(surface);
      vec3 view = normalize(cameraPosition-worldPosition);
      vec3 light = normalize(vec3(-.36+pointer.x*.31,.7+pointer.y*.24,.95));
      float diffuse = max(dot(normal, light), 0.);
      float reflection = pow(max(dot(normal, normalize(light+view)),0.), 12.);
      float rim = pow(1.-max(dot(view,normal),0.),3.);
      float grain = sin(strip.y*360. + sin(strip.x*930.)*.59)*.09;
      float seams = pow(max(0.,cos((strip.x+strip.y*.12)*55.)),12.);
      float cut = metal*seams*.13;
      float current = fract(strip.x*1.42 - route*.28);
      float passing = exp(-pow((current-.50)*5.,2.));
      vec3 color = base * (.24 + diffuse*.96 + grain - cut);
      color += reflection*vec3(.56,.304,.151) + rim*vec3(.21,.078,.028);
      color += passing*diffuse*vec3(.15,.072,.022);
      gl_FragColor = vec4(color,1.);
      #include <colorspace_fragment>
    }`
}

// The ends connect above and below the viewport while the bends track the composition of each chapter.
const widePath = [
  [[1.20,1.18],[.93,.73],[.55,.75],[.37,.47],[.69,.14],[1.01,-.36],[.55,-.86],[-.21,-1.21]],
  [[1.08,1.19],[.75,.85],[.29,.69],[.21,.23],[.71,-.04],[.87,-.48],[.27,-.86],[-.30,-1.19]],
  [[.91,1.19],[.70,.76],[-.33,.60],[-.85,.29],[-1.00,-.26],[-.49,-.79],[.47,-.86],[.89,-1.16]],
  [[-.98,1.19],[-.83,.73],[-.42,.52],[.33,.49],[.60,.24],[.94,-.16],[.81,-.83],[.30,-1.18]],
  [[.83,1.20],[.76,.79],[.91,.45],[.99,.06],[.67,-.41],[.32,-.66],[-.59,-.84],[-.93,-1.17]],
  [[-.99,1.24],[-.87,.76],[-.50,.48],[.12,.69],[.87,.38],[.78,-.37],[.12,-.79],[-.54,-1.21]],
  [[-.77,1.18],[-.84,.69],[-.66,.32],[-.39,.68],[-.19,.58],[-.43,.00],[-.75,-.62],[-.55,-1.12]],
  [[-.69,1.16],[-.83,.66],[-.72,.08],[-.35,-.23],[-.13,.17],[-.36,.47],[-.64,-.24],[-.51,-1.16]]
]
const narrowPath = [
  [[.98,1.15],[.81,.83],[.63,.56],[.70,.04],[.88,-.28],[.67,-.74],[-.23,-.87],[-.56,-1.14]],
  [[.92,1.17],[.91,.72],[.76,.47],[.86,-.02],[.96,-.37],[.69,-.76],[-.34,-.91],[-.71,-1.18]],
  [[-.75,1.16],[-.83,.76],[-.66,.45],[-.87,-.02],[-.93,-.34],[-.63,-.69],[.55,-.90],[.92,-1.18]],
  [[.82,1.19],[.79,.84],[.86,.52],[.57,.18],[.73,-.19],[.95,-.54],[.64,-.84],[.09,-1.14]],
  [[.97,1.15],[.83,.76],[.94,.34],[.94,-.11],[.70,-.47],[.45,-.67],[-.53,-.87],[-.83,-1.17]],
  [[-.88,1.18],[-.78,.74],[-.61,.40],[.27,.52],[.86,.24],[.92,-.30],[.61,-.79],[-.03,-1.19]],
  [[.91,1.19],[.90,.78],[.56,.50],[.26,.52],[.39,.10],[.85,.02],[.97,-.46],[.80,-1.16]],
  [[.85,1.21],[.78,.76],[.50,.62],[.45,.38],[.69,.27],[.91,.32],[.94,-.25],[.92,-1.15]]
]

function capsule(path,x,y) {
  const r = y
  const run = x-r
  path.moveTo(-run,y)
  path.lineTo(run,y)
  path.absarc(run,0,r,Math.PI/2,-Math.PI/2,true)
  path.lineTo(-run,-y)
  path.absarc(-run,0,r,-Math.PI/2,Math.PI/2,true)
  path.closePath()
  return path
}

function bronze(base,metal) {
  return new ShaderMaterial({
    uniforms:{ base:{value:new Color(base)}, route:{value:0}, pointer:{value:null}, metal:{value:metal} },
    ...shader
  })
}

function forgeChain(curve) {
  const shape = capsule(new Shape(),.59,.32)
  shape.holes.push(capsule(new Path(),.408,.15))
  const profile = new ExtrudeGeometry(shape, {
    depth:.13, curveSegments:15, steps:1,
    bevelEnabled:true, bevelThickness:.052, bevelSize:.046, bevelSegments:4
  })
  profile.translate(0,0,-.065)
  // The machined edge stays rounded across the triangles produced by the extruder.
  profile.deleteAttribute('normal')
  profile.deleteAttribute('uv')
  const link = mergeVertices(profile)
  link.computeVertexNormals()
  profile.dispose()
  const collar = new BoxGeometry(.098,.18,.18)
  const metal = new MeshStandardMaterial({ color:'#936748', metalness:.91, roughness:.33, envMapIntensity:1.22 })
  const material = new MeshStandardMaterial({ color:'#4f3225',metalness:.82,roughness:.47,envMapIntensity:.92 })
  const studsMaterial = new MeshStandardMaterial({ color:'#ad8658',metalness:.86,roughness:.26,envMapIntensity:1.06 })
  const bolt = new CylinderGeometry(.045,.055,.045,6,1)
  bolt.rotateX(Math.PI/2)
  const slot = new BoxGeometry(.063,.013,.010)
  const detail = new Object3D()
  metal.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 bronzeSpot;\n' + shader.vertexShader
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbronzeSpot=position;')
    shader.fragmentShader = 'varying vec3 bronzeSpot;\n' + shader.fragmentShader
    shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>', `
      #include <roughnessmap_fragment>
      float brushed = sin(bronzeSpot.y*287. + sin(bronzeSpot.x*96.)*.21);
      float largeGrain = sin(bronzeSpot.x*31.+bronzeSpot.y*29.)*sin(bronzeSpot.z*47.-bronzeSpot.y*19.);
      roughnessFactor = clamp(roughnessFactor + brushed*.038 + largeGrain*.045,.20,.51);
      float casting = smoothstep(.18,.53,abs(bronzeSpot.x));
      float recess = smoothstep(0.01,.071,abs(abs(bronzeSpot.y)-.239));
      diffuseColor.rgb *= (.81+largeGrain*.10+casting*.14)*(.67+recess*.33);
    `)
  }
  const length = 33
  const links = new InstancedMesh(link,metal,length)
  const pins = new InstancedMesh(collar,material,length*2)
  const studs = new InstancedMesh(bolt,studsMaterial,length*4)
  const slots = new InstancedMesh(slot,material,length*4)
  const group = new Group()
  const pose = new Object3D()
  const pivot = new Vector3()
  const marker = new Vector3()
  const direction = new Vector3()
  const axis = new Vector3()
  const perpendicular = new Vector3()
  const normal = new Vector3()
  const basis = new Matrix4()
  const z = new Vector3(0,0,1)
  links.frustumCulled = false
  pins.frustumCulled = false
  studs.frustumCulled = false
  slots.frustumCulled = false
  group.add(links,pins,studs,slots)

  function draw(travel,wide) {
    curve.updateArcLengths()
    const dimension = curve.getLength()
    const count = wide ? length : length-3
    const spacing = dimension / count
    const advance = travel*1.46
    const linksPassed = Math.floor(advance)
    links.count = count
    pins.count = 2*count
    studs.count = 4*count
    slots.count = 4*count
    for (let i=0;i<count;i++) {
      const t=(i+advance-linksPassed)/count
      curve.getPointAt(t,pivot)
      curve.getTangentAt(t,direction).normalize()
      perpendicular.crossVectors(z,direction).normalize()
      normal.crossVectors(direction,perpendicular).normalize()
      const twist = (i+linksPassed)%2 ? .99 : -.17
      const turn = twist + Math.sin(t*12.5+travel*1.75)*.27
      perpendicular.applyAxisAngle(direction,turn)
      normal.applyAxisAngle(direction,turn)
      basis.makeBasis(direction,perpendicular,normal)
      pose.quaternion.setFromRotationMatrix(basis)
      const size = spacing*(wide ? 1.46 : 1.32) * (1+Math.sin(t*7.0+travel)*.10)
      pose.scale.set(size,size,size)
      pose.position.copy(pivot)
      pose.updateMatrix()
      links.setMatrixAt(i,pose.matrix)
      for (let side=0;side<2;side++) {
        marker.copy(pivot).addScaledVector(perpendicular,(side===0?-.235:.235)*size)
        pose.position.copy(marker)
        pose.updateMatrix()
        pins.setMatrixAt(i*2+side,pose.matrix)
        detail.scale.setScalar(size)
        detail.quaternion.copy(pose.quaternion)
        for (let face=0;face<2;face++) {
          const sign = face===0 ? -1 : 1
          const index = i*4+side*2+face
          detail.position.copy(marker).addScaledVector(normal,sign*.122*size)
          detail.updateMatrix()
          studs.setMatrixAt(index,detail.matrix)
          detail.position.addScaledVector(normal,sign*.025*size)
          detail.updateMatrix()
          slots.setMatrixAt(index,detail.matrix)
        }
      }
    }
    links.instanceMatrix.needsUpdate = true
    pins.instanceMatrix.needsUpdate = true
    studs.instanceMatrix.needsUpdate = true
    slots.instanceMatrix.needsUpdate = true
  }
  function dispose() {
    links.dispose()
    pins.dispose()
    studs.dispose()
    slots.dispose()
    studsMaterial.dispose()
    bolt.dispose()
    slot.dispose()
    material.dispose()
    metal.dispose()
    collar.dispose()
    link.dispose()
  }
  return {group,draw,dispose}
}

export default function makeRibbon() {
  const count = (segments+1)*(profile+1)
  const points = new Float32Array(count*3)
  const normals = new Float32Array(count*3)
  const uv = new Float32Array(count*2)
  const faces = []
  for (let i=0;i<=segments;i++) {
    for (let j=0;j<=profile;j++) {
      const index = i*(profile+1)+j
      uv[index*2] = i/segments
      uv[index*2+1] = j/profile
      if (i < segments && j < profile) {
        faces.push(index,index+profile+1,index+1,
          index+1,index+profile+1,index+profile+2)
      }
    }
  }
  const geometry = new BufferGeometry()
  geometry.setIndex(faces)
  geometry.setAttribute('position',new BufferAttribute(points,3).setUsage(DynamicDrawUsage))
  geometry.setAttribute('normal',new BufferAttribute(normals,3).setUsage(DynamicDrawUsage))
  geometry.setAttribute('uv',new BufferAttribute(uv,2))
  const material = bronze('#865431',0)
  const mesh = new Mesh(geometry,material)
  mesh.frustumCulled = false

  const curve = new CatmullRomCurve3(Array.from({length:8},()=>new Vector3()))
  const chain = forgeChain(curve)
  const root = new Group()
  root.add(mesh,chain.group)
  const ray = new Vector3()
  const center = new Vector3()
  const next = new Vector3()
  const tangent = new Vector3()
  const axis = new Vector3(0,0,1)
  const side = new Vector3()
  const normal = new Vector3()

  function draw(camera,travel,pointer,wide,railTravel,anchor) {
    const path = wide ? widePath : narrowPath
    const current = Math.min(path.length-2,Math.floor(travel))
    const p = Math.min(1,travel-current)
    const eased = p*p*(3-2*p)
    let suspension
    if (anchor && travel<5.86) {
      const [left,right,top,bottom] = anchor.coordinates
      const w = right-left
      const h = top-bottom
      const margin = wide ? .13 : .11
      // Two bends obey the actual photo frame. The middle is masked by the photograph itself.
      suspension = [
        [right+margin+.12,1.23],
        [left+w*.76,Math.min(1.04,top+.16)],
        [left+w*.14,Math.min(.92,top+.09)],
        [left-margin,top-h*.34],
        [left+w*.40,bottom+h*.35],
        [right+margin,bottom+h*.26],
        [right-margin*.3,Math.max(-1.05,bottom-.13)],
        [left+w*.30,-1.20]
      ]
    }
    for (let i=0;i<curve.points.length;i++) {
      const [x,y] = path[current][i]
      const [nx,ny] = path[current+1][i]
      const wobble = Math.sin(i*1.25+travel*1.78)*.052
      const baseX = x+(nx-x)*eased
      const baseY = y+(ny-y)*eased
      const pull = suspension ? anchor.weight*(i===0 || i===7 ? .22 : .98) : 0
      const targetX = suspension ? suspension[i][0] : baseX
      const targetY = suspension ? suspension[i][1] : baseY
      ray.set(baseX+(targetX-baseX)*pull+wobble+pointer.x*.036,baseY+(targetY-baseY)*pull+pointer.y*.035,.5).unproject(camera)
      ray.sub(camera.position).normalize()
      const z = -1.04+Math.sin(i*.96+travel*1.52)*1.37 + Math.sin(railTravel*10+i*.9)*.15
      curve.points[i].copy(camera.position).addScaledVector(ray,(z-camera.position.z)/ray.z)
    }

    const diameter = Math.min(1,camera.aspect) * (wide ? .065 : .075)
    for (let i=0;i<=segments;i++) {
      const t = i/segments
      curve.getPoint(t,center)
      curve.getPoint(i===segments ? t-.001 : t+.001,next)
      tangent.subVectors(next,center).multiplyScalar(i===segments ? -1 : 1).normalize()
      side.crossVectors(tangent,axis).normalize()
      normal.crossVectors(side,tangent).normalize()
      const bend = Math.sin(t*13+travel*1.45)
      const twist = bend*.75 + Math.sin(t*26-travel*2)*.25
      side.applyAxisAngle(tangent,twist)
      normal.applyAxisAngle(tangent,twist)
      const radius = diameter * (.66+.25*bend+.25*Math.sin(Math.PI*t))
      for (let j=0;j<=profile;j++) {
        const angle = j/profile*Math.PI*2
        const u = Math.cos(angle)
        const v = Math.sin(angle)
        const index = (i*(profile+1)+j)*3
        points[index] = center.x+radius*(side.x*u+normal.x*v*.36)
        points[index+1] = center.y+radius*(side.y*u+normal.y*v*.36)
        points[index+2] = center.z+radius*(side.z*u+normal.z*v*.36)
        const smooth = Math.hypot(u,v/.36)
        normals[index] = (side.x*u+normal.x*v/.36)/smooth
        normals[index+1] = (side.y*u+normal.y*v/.36)/smooth
        normals[index+2] = (side.z*u+normal.z*v/.36)/smooth
      }
    }
    material.uniforms.route.value = travel
    material.uniforms.pointer.value = pointer
    geometry.attributes.position.needsUpdate = true
    geometry.attributes.normal.needsUpdate = true
    chain.draw(travel,wide)
  }

  return { mesh:root, draw, dispose() { geometry.dispose();material.dispose();chain.dispose() } }
}
