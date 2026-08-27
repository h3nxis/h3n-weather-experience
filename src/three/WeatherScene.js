import * as THREE from 'three'
import { glowTexture, cloudPuffTexture, cirrusTexture, rainStreakTexture, snowflakeTexture, disposeTextureCache } from './textures.js'

const clamp01 = t => Math.max(0, Math.min(1, t))
const lerp = (a, b, t) => a + (b - a) * t
const damp = (a, b, lambda, dt) => lerp(a, b, 1 - Math.exp(-lambda * dt))

/* ============================================================
   Art-direction presets per condition. All scene values are
   TARGETS — the render loop interpolates toward them each frame,
   so city/condition changes crossfade instead of snapping.
   Depth model (camera looks down -Z from ~z=16):
     z = -140..-60  → sky dome / stars / sun & moon (FAR)
     z = -55..-12   → cloud fields (MID)
     z = -8..+6     → precipitation / moisture (NEAR)
   Clouds therefore never pass in front of the sun disc.
   ============================================================ */
export const PRESETS = {
  clear: {
    fogColor: 0x2a3f66, fogDensity: 0.0055,
    skyTop: 0x16294a, skyHorizon: 0x7fa3c4, skyGround: 0xc9a27a,
    sunIntensity: 1.0, moonIntensity: 0,
    cloudCount: 5, cloudOpacity: 0.32, cloudScale: 1.15, cloudY: 14, cirrus: true,
    starOpacity: 0.0, lightColor: 0xfff1d6, lightIntensity: 1.35, ambient: 0.55,
    precip: null, hazeOpacity: 0.05, exposure: 1.05
  },
  partly: {
    fogColor: 0x33475f, fogDensity: 0.006,
    skyTop: 0x182c48, skyHorizon: 0x7492ad, skyGround: 0xa99a86,
    sunIntensity: 0.65, moonIntensity: 0,
    cloudCount: 10, cloudOpacity: 0.45, cloudScale: 1.35, cloudY: 11, cirrus: false,
    starOpacity: 0.0, lightColor: 0xf3e6cf, lightIntensity: 1.1, ambient: 0.62,
    precip: null, hazeOpacity: 0.08, exposure: 1.02
  },
  cloudy: {
    fogColor: 0x39404d, fogDensity: 0.0105,
    skyTop: 0x232a36, skyHorizon: 0x69707d, skyGround: 0x77746e,
    sunIntensity: 0.18, moonIntensity: 0,
    cloudCount: 17, cloudOpacity: 0.72, cloudScale: 1.8, cloudY: 8, cirrus: false,
    starOpacity: 0.0, lightColor: 0xdfe3ea, lightIntensity: 0.75, ambient: 0.78,
    precip: null, hazeOpacity: 0.13, exposure: 0.98
  },
  fog: {
    fogColor: 0x43484f, fogDensity: 0.032,
    skyTop: 0x33373d, skyHorizon: 0x767b83, skyGround: 0x74767a,
    sunIntensity: 0.06, moonIntensity: 0,
    cloudCount: 12, cloudOpacity: 0.55, cloudScale: 2.4, cloudY: 5, cirrus: false,
    starOpacity: 0.0, lightColor: 0xe3e6ea, lightIntensity: 0.6, ambient: 0.85,
    precip: null, hazeOpacity: 0.32, exposure: 0.95
  },
  rain: {
    fogColor: 0x1d2836, fogDensity: 0.014,
    skyTop: 0x111823, skyHorizon: 0x3c4c5e, skyGround: 0x3a4149,
    sunIntensity: 0.08, moonIntensity: 0,
    cloudCount: 19, cloudOpacity: 0.78, cloudScale: 1.9, cloudY: 8, cirrus: false,
    starOpacity: 0.0, lightColor: 0xbccadb, lightIntensity: 0.68, ambient: 0.72,
    precip: 'rain', rainHeavy: false, hazeOpacity: 0.16, exposure: 0.96
  },
  storm: {
    fogColor: 0x12151f, fogDensity: 0.016,
    skyTop: 0x08090f, skyHorizon: 0x252a38, skyGround: 0x22242e,
    sunIntensity: 0.03, moonIntensity: 0,
    cloudCount: 24, cloudOpacity: 0.88, cloudScale: 2.2, cloudY: 7, cirrus: false,
    starOpacity: 0.0, lightColor: 0x9aa2b8, lightIntensity: 0.5, ambient: 0.55,
    precip: 'rain', rainHeavy: true, storm: true, hazeOpacity: 0.18, exposure: 0.9
  },
  snow: {
    fogColor: 0x39424f, fogDensity: 0.02,
    skyTop: 0x272f3c, skyHorizon: 0x8b97a6, skyGround: 0xb9bec4,
    sunIntensity: 0.22, moonIntensity: 0,
    cloudCount: 15, cloudOpacity: 0.6, cloudScale: 2.0, cloudY: 7, cirrus: false,
    starOpacity: 0.0, lightColor: 0xe8edf4, lightIntensity: 0.8, ambient: 0.9,
    precip: 'snow', hazeOpacity: 0.2, exposure: 1.0
  },
  night: {
    fogColor: 0x070b16, fogDensity: 0.0075,
    skyTop: 0x030409, skyHorizon: 0x101828, skyGround: 0x151b29,
    sunIntensity: 0, moonIntensity: 0.9,
    cloudCount: 4, cloudOpacity: 0.22, cloudScale: 1.2, cloudY: 13, cirrus: false,
    starOpacity: 1.0, lightColor: 0x93a4c9, lightIntensity: 0.42, ambient: 0.32,
    precip: null, hazeOpacity: 0.04, exposure: 0.92
  }
}

/** Map a resolved theme key + isDay to a preset key. */
export function presetKey(themeKey, isDay) {
  if (!isDay && (themeKey === 'clear' || themeKey === 'partly')) return 'night'
  return PRESETS[themeKey] ? themeKey : 'clear'
}

export class WeatherScene {
  constructor(container) {
    this.container = container
    this.disposed = false
    this.prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    // --- renderer ---
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
    const w = container.clientWidth || window.innerWidth
    const h = container.clientHeight || window.innerHeight
    this.renderer.setSize(w, h)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75))
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.0
    this.renderer.domElement.style.width = '100%'
    this.renderer.domElement.style.height = '100%'
    container.appendChild(this.renderer.domElement)

    // --- core ---
    this.scene = new THREE.Scene()
    this.scene.fog = new THREE.FogExp2(PRESETS.clear.fogColor, PRESETS.clear.fogDensity)
    this.camera = new THREE.PerspectiveCamera(52, w / h, 0.1, 400)
    this.camera.position.set(0, 0, 16)
    this.clock = new THREE.Clock()

    // interpolated current state ← targets
    this.state = {
      fogColor: new THREE.Color(PRESETS.clear.fogColor),
      fogDensity: PRESETS.clear.fogDensity,
      skyTop: new THREE.Color(PRESETS.clear.skyTop),
      skyHorizon: new THREE.Color(PRESETS.clear.skyHorizon),
      skyGround: new THREE.Color(PRESETS.clear.skyGround),
      sunIntensity: 1, moonIntensity: 0,
      cloudCount: 5, cloudOpacity: 0.32, cloudScale: 1.15, cloudY: 14, cirrus: true,
      starOpacity: 0, lightColor: new THREE.Color(PRESETS.clear.lightColor),
      lightIntensity: 1.35, ambient: 0.55, hazeOpacity: 0.05, exposure: 1.05,
      presetKey: 'clear', storm: false
    }
    this.target = null // set by setCondition

    // pointer (raw + damped)
    this.pointerNdc = new THREE.Vector2(0, 0)
    this.pointerSmooth = new THREE.Vector2(0, 0)
    this.pointerWorld = new THREE.Vector3()
    this.raycaster = new THREE.Raycaster()

    // camera flight
    this.flight = null
    this.onFlightDone = null

    // scroll offset from the rail (drives subtle camera drift)
    this.scrollProgress = 0

    this._buildSky()
    this._buildCelestial()
    this._buildStars()
    this._buildClouds()
    this._buildPrecipitation()
    this._buildHaze()
    this._bindEvents()

    this._raf = requestAnimationFrame(this._tick)
  }

  /* ---------------- construction ---------------- */

  _buildSky() {
    // Large inverted sphere with vertical gradient shader — the atmosphere itself.
    const geo = new THREE.SphereGeometry(180, 32, 20)
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        top: { value: new THREE.Color(PRESETS.clear.skyTop) },
        horizon: { value: new THREE.Color(PRESETS.clear.skyHorizon) },
        ground: { value: new THREE.Color(PRESETS.clear.skyGround) }
      },
      vertexShader: /* glsl */`
        varying vec3 vPos;
        void main() {
          vPos = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */`
        varying vec3 vPos;
        uniform vec3 top; uniform vec3 horizon; uniform vec3 ground;
        void main() {
          float h = normalize(vPos).y;           // -1 .. 1
          vec3 col;
          if (h >= 0.0) {
            col = mix(horizon, top, pow(clamp(h * 1.6, 0.0, 1.0), 0.75));
          } else {
            col = mix(horizon, ground, clamp(-h * 2.2, 0.0, 1.0));
          }
          gl_FragColor = vec4(col, 1.0);
        }`
    })
    this.skyMat = mat
    this.skyDome = new THREE.Mesh(geo, mat)
    this.skyDome.renderOrder = -100
    this.scene.add(this.skyDome)

    // lights
    this.ambient = new THREE.AmbientLight(0xbfcadd, 0.55)
    this.scene.add(this.ambient)
    this.sunLight = new THREE.DirectionalLight(0xfff1d6, 1.3)
    this.sunLight.position.set(30, 40, -60)
    this.scene.add(this.sunLight)
    this.moonLight = new THREE.DirectionalLight(0x93a4c9, 0)
    this.moonLight.position.set(-24, 34, -50)
    this.scene.add(this.moonLight)
  }

  _buildCelestial() {
    this.sunGroup = new THREE.Group()
    // soft solar disk
    this.sunDiskMat = new THREE.SpriteMaterial({
      map: glowTexture('rgba(255,240,214,1)', 0.22),
      transparent: true, opacity: 0.95,
      blending: THREE.AdditiveBlending, depthWrite: false
    })
    const disk = new THREE.Sprite(this.sunDiskMat)
    disk.scale.setScalar(26)
    this.sunGroup.add(disk)
    this.sunDisk = disk
    // wide atmospheric bloom
    this.sunBloomMat = new THREE.SpriteMaterial({
      map: glowTexture('rgba(255,214,150,0.85)', 0.12),
      transparent: true, opacity: 0.5,
      blending: THREE.AdditiveBlending, depthWrite: false
    })
    const bloom = new THREE.Sprite(this.sunBloomMat)
    bloom.scale.setScalar(120)
    bloom.name = 'bloom'
    this.sunGroup.add(bloom)
    // directional haze band under the sun
    this.sunHazeMat = new THREE.SpriteMaterial({
      map: glowTexture('rgba(255,205,150,0.4)', 0.08),
      transparent: true, opacity: 0.28,
      blending: THREE.AdditiveBlending, depthWrite: false
    })
    const haze = new THREE.Sprite(this.sunHazeMat)
    haze.scale.set(190, 90, 1)
    haze.position.y = -14
    this.sunGroup.add(haze)

    this.sunGroup.position.set(38, 26, -130)
    this.sunGroup.visible = true
    this.scene.add(this.sunGroup)

    // moon — crisp pale disk with tight halo
    this.moonGroup = new THREE.Group()
    this.moonDiskMat = new THREE.SpriteMaterial({
      map: (() => {
        // crisper falloff for the moon body
        const c = document.createElement('canvas')
        c.width = c.height = 128
        const ctx = c.getContext('2d')
        let g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
        g.addColorStop(0, 'rgba(235,240,250,1)')
        g.addColorStop(0.42, 'rgba(228,234,246,1)')
        g.addColorStop(0.5, 'rgba(210,220,240,0.55)')
        g.addColorStop(1, 'rgba(200,212,236,0)')
        ctx.fillStyle = g
        ctx.fillRect(0, 0, 128, 128)
        const tex = new THREE.CanvasTexture(c)
        tex.colorSpace = THREE.SRGBColorSpace
        return tex
      })(),
      transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false
    })
    const moonDisk = new THREE.Sprite(this.moonDiskMat)
    moonDisk.scale.setScalar(17)
    this.moonGroup.add(moonDisk)
    this.moonGlowMat = new THREE.SpriteMaterial({
      map: glowTexture('rgba(190,204,235,0.6)', 0.14),
      transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false
    })
    const mg = new THREE.Sprite(this.moonGlowMat)
    mg.scale.setScalar(58)
    this.moonGroup.add(mg)
    this.moonGroup.position.set(-44, 30, -128)
    this.moonGroup.visible = false
    this.scene.add(this.moonGroup)
  }

  _buildStars() {
    const group = new THREE.Group()
    this.starMats = []
    const makeLayer = (count, size, spreadX, spreadY, zBase, zRange, baseOpacity) => {
      const pos = new Float32Array(count * 3)
      const phase = new Float32Array(count)
      for (let i = 0; i < count; i++) {
        pos[i * 3] = (Math.random() - 0.5) * spreadX
        pos[i * 3 + 1] = (Math.random() - 0.5) * spreadY
        pos[i * 3 + 2] = zBase - Math.random() * zRange
        phase[i] = Math.random() * Math.PI * 2
      }
      const geo = new THREE.BufferGeometry()
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
      const mat = new THREE.PointsMaterial({
        color: 0xdfe6f5, size, sizeAttenuation: true,
        map: glowTexture('rgba(255,255,255,0.95)', 0.3),
        transparent: true, opacity: 0, depthWrite: false,
        blending: THREE.AdditiveBlending
      })
      mat.userData.phase = phase
      mat.userData.baseSize = size
      mat.userData.baseOpacity = baseOpacity
      this.starMats.push(mat)
      return new THREE.Points(geo, mat)
    }
    group.add(makeLayer(420, 0.55, 260, 150, -135, 40, 0.95))  // near stars
    group.add(makeLayer(500, 0.32, 320, 180, -155, 50, 0.7))   // far field
    this.stars = group
    this.scene.add(group)
  }

  _buildClouds() {
    // Reusable sprite pool — puffs are recycled between conditions.
    this.cloudPool = []
    this.cloudGroup = new THREE.Group()
    this.scene.add(this.cloudGroup)
    this.cirrusGroup = new THREE.Group()
    this.cirrusMats = []
    for (let i = 0; i < 5; i++) {
      const mat = new THREE.SpriteMaterial({
        map: cirrusTexture(i + 2),
        transparent: true, opacity: 0, depthWrite: false,
        blending: THREE.NormalBlending
      })
      this.cirrusMats.push(mat)
      const sp = new THREE.Sprite(mat)
      sp.scale.set(150 + i * 30, 34, 1)
      sp.position.set((Math.random() - 0.5) * 160, 24 + Math.random() * 22, -110 - i * 8)
      sp.userData.drift = 0.15 + Math.random() * 0.25
      this.cirrusGroup.add(sp)
    }
    this.scene.add(this.cirrusGroup)
  }

  _makeCloudPuff(index) {
    const tint = index % 3 === 0 ? '255,255,255' : index % 3 === 1 ? '242,246,252' : '228,235,245'
    const mat = new THREE.SpriteMaterial({
      map: cloudPuffTexture(index % 7 + 1, tint),
      transparent: true, opacity: 0.4, depthWrite: false,
      blending: THREE.NormalBlending
    })
    const sp = new THREE.Sprite(mat)
    sp.userData.isPuff = true
    return sp
  }

  _layoutClouds(count, scaleMul, yBase) {
    // grow pool as needed; hide extras
    while (this.cloudPool.length < count) {
      const puff = this._makeCloudPuff(this.cloudPool.length)
      this.cloudPool.push(puff)
      this.cloudGroup.add(puff)
    }
    this.cloudPool.forEach((puff, i) => {
      const active = i < count
      puff.visible = active
      if (!active) return
      if (!puff.userData.placed) {
        // deterministic-ish scatter across the mid band
        puff.position.set(
          (Math.random() - 0.5) * 170,
          yBase + (Math.random() - 0.35) * 16,
          -12 - Math.random() * 44
        )
        puff.userData.speed = 0.25 + Math.random() * 0.55
        puff.userData.baseScale = (7 + Math.random() * 9) * scaleMul
        puff.userData.wobPhase = Math.random() * Math.PI * 2
        puff.userData.placed = true
      }
      puff.userData.targetScale = (7 + ((i * 37) % 9)) * scaleMul
      puff.userData.targetOpacity = 0.34 + ((i * 53) % 30) / 100
    })
  }

  _buildPrecipitation() {
    this.precipKind = null
    this.precipPoints = null

    // RAIN — LineSegments give real streaks with per-drop length variation.
    this.rainGeo = null
    this.snowGeo = null
  }

  _ensureRain(heavy) {
    if (this.rainGeo && this.precipKind === 'rain') return
    this._clearPrecip()
    this.precipKind = 'rain'
    const count = heavy ? 900 : 520
    const segs = new Float32Array(count * 2 * 3)
    const meta = new Float32Array(count * 4) // x,y,z,speed
    for (let i = 0; i < count; i++) {
      meta[i * 4] = (Math.random() - 0.5) * 56
      meta[i * 4 + 1] = Math.random() * 44 - 16
      meta[i * 4 + 2] = 4 - Math.random() * 26
      // closer drops fall faster (perspective)
      const depthT = clamp01((meta[i * 4 + 2] + 22) / 26)
      meta[i * 4 + 3] = (14 + Math.random() * 10) * (0.6 + depthT * 0.7) * (heavy ? 1.25 : 1)
    }
    this.rainMeta = meta
    this.rainCount = count
    this.rainLen = heavy ? 1.5 : 1.05
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(segs, 3))
    const mat = new THREE.LineBasicMaterial({
      color: 0xaecbe4, transparent: true, opacity: 0.32, depthWrite: false,
      blending: THREE.AdditiveBlending
    })
    this.rainObj = new THREE.LineSegments(geo, mat)
    this.rainObj.frustumCulled = false
    this.scene.add(this.rainObj)
  }

  _ensureSnow() {
    if (this.snowGeo && this.precipKind === 'snow') return
    this._clearPrecip()
    this.precipKind = 'snow'
    const count = 700
    const pos = new Float32Array(count * 3)
    const meta = new Float32Array(count * 4) // x,y,z,speed
    const phases = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      meta[i * 4] = (Math.random() - 0.5) * 56
      meta[i * 4 + 1] = Math.random() * 44 - 16
      meta[i * 4 + 2] = 5 - Math.random() * 26
      const depthT = clamp01((meta[i * 4 + 2] + 21) / 26)
      meta[i * 4 + 3] = (1.1 + Math.random() * 1.4) * (0.55 + depthT * 0.8)
      phases[i] = Math.random() * Math.PI * 2
    }
    this.snowMeta = meta
    this.snowPhases = phases
    this.snowCount = count
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    const mat = new THREE.PointsMaterial({
      size: 0.5, sizeAttenuation: true,
      map: snowflakeTexture(),
      transparent: true, opacity: 0.75, depthWrite: false,
      blending: THREE.NormalBlending
    })
    this.snowObj = new THREE.Points(geo, mat)
    this.snowObj.frustumCulled = false
    this.scene.add(this.snowObj)
  }

  _clearPrecip() {
    if (this.rainObj) {
      this.scene.remove(this.rainObj)
      this.rainObj.geometry.dispose()
      this.rainObj.material.dispose()
      this.rainObj = null
    }
    if (this.snowObj) {
      this.scene.remove(this.snowObj)
      this.snowObj.geometry.dispose()
      this.snowObj.material.dispose()
      this.snowObj = null
    }
    this.precipKind = null
  }

  _buildHaze() {
    // Near-layer moisture veil — huge soft sprites that compress depth in fog.
    this.hazeMats = []
    this.hazeGroup = new THREE.Group()
    for (let i = 0; i < 4; i++) {
      const mat = new THREE.SpriteMaterial({
        map: glowTexture('rgba(200,208,218,0.5)', 0.06),
        transparent: true, opacity: 0, depthWrite: false
      })
      this.hazeMats.push(mat)
      const sp = new THREE.Sprite(mat)
      sp.scale.set(150 + i * 40, 90 + i * 24, 1)
      sp.position.set((Math.random() - 0.5) * 60, (Math.random() - 0.5) * 24, -6 - i * 7)
      this.hazeGroup.add(sp)
    }
    this.scene.add(this.hazeGroup)
  }

  _bindEvents() {
    this._onResize = () => {
      const w = this.container.clientWidth || window.innerWidth
      const h = this.container.clientHeight || window.innerHeight
      this.camera.aspect = w / h
      this.camera.updateProjectionMatrix()
      this.renderer.setSize(w, h)
    }
    this._onPointer = (e) => {
      this.pointerNdc.x = (e.clientX / window.innerWidth) * 2 - 1
      this.pointerNdc.y = -(e.clientY / window.innerHeight) * 2 + 1
    }
    this._onVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(this._raf)
        this._raf = null
      } else if (!this._raf && !this.disposed) {
        this.clock.getDelta() // swallow paused time
        this._raf = requestAnimationFrame(this._tick)
      }
    }
    window.addEventListener('resize', this._onResize)
    window.addEventListener('pointermove', this._onPointer, { passive: true })
    document.addEventListener('visibilitychange', this._onVisibility)
  }

  /* ---------------- public API ---------------- */

  /** Set target condition; every value crossfades in the loop. */
  setCondition(themeKey, isDay) {
    const key = presetKey(themeKey, isDay)
    const p = PRESETS[key]
    this.target = {
      key,
      fogColor: new THREE.Color(p.fogColor),
      fogDensity: p.fogDensity,
      skyTop: new THREE.Color(p.skyTop),
      skyHorizon: new THREE.Color(p.skyHorizon),
      skyGround: new THREE.Color(p.skyGround),
      sunIntensity: p.sunIntensity,
      moonIntensity: p.moonIntensity,
      cloudCount: p.cloudCount,
      cloudScale: p.cloudScale,
      cloudOpacity: p.cloudOpacity,
      cirrus: p.cirrus,
      starOpacity: p.starOpacity,
      lightColor: new THREE.Color(p.lightColor),
      lightIntensity: p.lightIntensity,
      ambient: p.ambient,
      hazeOpacity: p.hazeOpacity,
      exposure: p.exposure,
      precip: p.precip,
      rainHeavy: !!p.rainHeavy,
      storm: !!p.storm
    }
    // precipitation objects swap immediately (geometry), visuals fade via opacity
    if (this.target.precip === 'rain') this._ensureRain(this.target.rainHeavy)
    else if (this.target.precip === 'snow') this._ensureSnow()
    else this._clearPrecip()
    // re-scatter clouds only when density demands more than the pool holds
    this._layoutClouds(this.target.cloudCount, this.target.cloudScale, p.cloudY)
  }

  /** Entrance flight: through the weather layer into composition. */
  startEntrance(durationSec = 2.6) {
    this._beginFlight({
      duration: this.prefersReducedMotion ? 0.01 : durationSec,
      path: [
        new THREE.Vector3(0, -1.5, 74),
        new THREE.Vector3(-3.5, 1.5, 44),
        new THREE.Vector3(2.5, 0.5, 26),
        new THREE.Vector3(0, 0, 16)
      ],
      lookFrom: new THREE.Vector3(0, 0.5, -60),
      lookTo: new THREE.Vector3(2.2, 0, -30)
    })
  }

  /** Short atmospheric transition when switching cities. */
  startCityTransition(durationSec = 1.1) {
    if (this.prefersReducedMotion) return
    this._beginFlight({
      duration: durationSec,
      path: [
        this.camera.position.clone(),
        new THREE.Vector3(this.camera.position.x + 2.4, this.camera.position.y + 0.8, this.camera.position.z - 7),
        new THREE.Vector3(0, 0, 16)
      ],
      lookFrom: this.camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(30),
      lookTo: new THREE.Vector3(2.2, 0, -30)
    })
  }

  _beginFlight({ duration, path, lookFrom, lookTo }) {
    this.flight = { t: 0, duration, path, lookFrom, lookTo }
  }

  setScrollProgress(p) {
    this.scrollProgress = clamp01(p)
  }

  dispose() {
    this.disposed = true
    cancelAnimationFrame(this._raf)
    this._raf = null
    window.removeEventListener('resize', this._onResize)
    window.removeEventListener('pointermove', this._onPointer)
    document.removeEventListener('visibilitychange', this._onVisibility)

    this.scene.traverse(obj => {
      if (obj.geometry) obj.geometry.dispose()
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material]
        mats.forEach(m => m.dispose())
      }
    })
    disposeTextureCache()
    this.renderer.dispose()
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement)
    }
  }

  /* ---------------- loop ---------------- */

  _tick = () => {
    this._raf = requestAnimationFrame(this._tick)
    const dt = Math.min(this.clock.getDelta(), 0.05)
    const t = this.clock.elapsedTime

    // ---- interpolate state toward targets ----
    if (this.target) {
      const s = this.state, g = this.target
      s.fogColor.lerp(g.fogColor, 1 - Math.exp(-1.6 * dt))
      this.scene.fog.color.copy(s.fogColor)
      s.fogDensity = damp(s.fogDensity, g.fogDensity, 1.6, dt)
      this.scene.fog.density = s.fogDensity
      s.skyTop.lerp(g.skyTop, 1 - Math.exp(-1.4 * dt))
      s.skyHorizon.lerp(g.skyHorizon, 1 - Math.exp(-1.4 * dt))
      s.skyGround.lerp(g.skyGround, 1 - Math.exp(-1.4 * dt))
      this.skyMat.uniforms.top.value.copy(s.skyTop)
      this.skyMat.uniforms.horizon.value.copy(s.skyHorizon)
      this.skyMat.uniforms.ground.value.copy(s.skyGround)
      s.sunIntensity = damp(s.sunIntensity, g.sunIntensity, 1.5, dt)
      s.moonIntensity = damp(s.moonIntensity, g.moonIntensity, 1.5, dt)
      s.lightColor.lerp(g.lightColor, 1 - Math.exp(-1.5 * dt))
      this.sunLight.color.copy(s.lightColor)
      s.lightIntensity = damp(s.lightIntensity, g.lightIntensity, 1.5, dt)
      this.sunLight.intensity = s.lightIntensity
      this.moonLight.intensity = s.moonIntensity * 0.5
      s.ambient = damp(s.ambient, g.ambient, 1.5, dt)
      this.ambient.intensity = s.ambient
      s.hazeOpacity = damp(s.hazeOpacity, g.hazeOpacity, 1.2, dt)
      this.hazeMats.forEach(m => { m.opacity = s.hazeOpacity })
      s.exposure = damp(s.exposure, g.exposure, 1.5, dt)
      this.renderer.toneMappingExposure = s.exposure
      s.starOpacity = damp(s.starOpacity, g.starOpacity, 1.2, dt)
      s.cloudOpacity = damp(s.cloudOpacity, g.cloudOpacity, 1.2, dt)
      s.storm = g.storm
      s.key = g.key

      // celestial visibility follows intensities
      this.sunGroup.visible = s.sunIntensity > 0.02
      this.moonGroup.visible = s.moonIntensity > 0.02
      this.sunDiskMat.opacity = s.sunIntensity * 0.95
      this.sunBloomMat.opacity = s.sunIntensity * 0.42
      this.sunHazeMat.opacity = s.sunIntensity * 0.26
      this.moonDiskMat.opacity = s.moonIntensity
      this.moonGlowMat.opacity = s.moonIntensity * 0.5

      // cirrus only in clear
      this.cirrusMats.forEach(m => {
        m.opacity = damp(m.opacity, g.cirrus ? 0.16 : 0, 1.0, dt)
      })

      // precip fade
      if (this.rainObj) this.rainObj.material.opacity = damp(this.rainObj.material.opacity, g.precip === 'rain' ? 0.34 : 0, 2, dt)
      if (this.snowObj) this.snowObj.material.opacity = damp(this.snowObj.material.opacity, g.precip === 'snow' ? 0.8 : 0, 2, dt)
    }

    // ---- damped pointer ----
    const dampRate = this.prefersReducedMotion ? 2 : 3.2
    this.pointerSmooth.x = damp(this.pointerSmooth.x, this.pointerNdc.x, dampRate, dt)
    this.pointerSmooth.y = damp(this.pointerSmooth.y, this.pointerNdc.y, dampRate, dt)
    // world-space pointer at z=0 plane
    this.raycaster.setFromCamera(this.pointerSmooth, this.camera)
    if (Math.abs(this.raycaster.ray.direction.z) > 1e-6) {
      const dist = -this.camera.position.z / this.raycaster.ray.direction.z
      this.pointerWorld.copy(this.camera.position).addScaledVector(this.raycaster.ray.direction, dist)
    }

    // ---- camera: flight or idle parallax ----
    if (this.flight) {
      const f = this.flight
      f.t += dt
      const raw = clamp01(f.t / f.duration)
      const e = this._easeInOut(raw)
      const pts = f.path
      // catmull-rom style smooth through control points
      const camPos = this._multiLerp(pts, e)
      this.camera.position.copy(camPos)
      const look = f.lookFrom.clone().lerp(f.lookTo, e)
      this.camera.lookAt(look)
      if (raw >= 1) {
        this.flight = null
        if (this.onFlightDone) { const cb = this.onFlightDone; this.onFlightDone = null; cb() }
      }
    } else {
      const par = this.prefersReducedMotion ? 0.25 : 1
      const tx = this.pointerSmooth.x * 1.15 * par + Math.sin(t * 0.05) * 0.3
      const ty = this.pointerSmooth.y * 0.55 * par + Math.cos(t * 0.04) * 0.18
      this.camera.position.x = damp(this.camera.position.x, tx, 1.8, dt)
      this.camera.position.y = damp(this.camera.position.y, ty, 1.8, dt)
      this.camera.position.z = damp(this.camera.position.z, 16, 1.2, dt)
      // scroll adds gentle downward tilt/dolly so the rail feels connected to the world
      const scrollDrift = this.scrollProgress
      const lookY = this.pointerSmooth.y * 0.35 * par - scrollDrift * 2.2
      const lookX = 2.2 + this.pointerSmooth.x * 0.6 * par
      this.camera.lookAt(lookX, lookY, -30)
      this.camera.rotation.z = Math.sin(t * 0.03) * 0.004
    }

    // ---- clouds drift + wind shear ----
    const windDir = this.state.storm ? 1.6 : 1
    this.cloudPool.forEach(puff => {
      if (!puff.visible) return
      puff.position.x += puff.userData.speed * windDir * dt * 2.4
      if (puff.position.x > 105) puff.position.x = -105
      const wob = Math.sin(t * 0.3 + puff.userData.wobPhase) * 0.4
      puff.position.y += wob * dt
      const targetScale = puff.userData.targetScale || 10
      const cur = puff.scale.x
      puff.scale.setScalar(damp(cur, targetScale, 1.2, dt))
      puff.material.opacity = damp(puff.material.opacity, (puff.userData.targetOpacity ?? 0.4) * this.state.cloudOpacity / 0.45, 1.2, dt)
      // pointer gently parts nearby clouds (soft, recovers)
      const dx = puff.position.x - this.pointerWorld.x
      const dy = puff.position.y - this.pointerWorld.y
      const d2 = dx * dx + dy * dy
      if (d2 < 90 && puff.position.z > -30) {
        const push = (9 - Math.sqrt(d2)) * 0.012 * par2(this)
        puff.position.x += dx * push
        puff.position.y += dy * push
      }
    })

    // cirrus slow drift
    this.cirrusGroup.children.forEach(sp => {
      sp.position.x += sp.userData.drift * dt
      if (sp.position.x > 130) sp.position.x = -130
    })

    // ---- rain physics ----
    if (this.rainObj && this.rainObj.material.opacity > 0.01) {
      const arr = this.rainObj.geometry.attributes.position.array
      const meta = this.rainMeta
      const L = this.rainLen
      for (let i = 0; i < this.rainCount; i++) {
        let mx = meta[i * 4], my = meta[i * 4 + 1], mz = meta[i * 4 + 2]
        const sp = meta[i * 4 + 3]
        my -= sp * dt
        // wind slant
        mx += (this.state.storm ? 4.5 : 1.4) * dt
        // soft pointer disturbance that decays back to the column
        if (mz > -6) {
          const dx = mx - this.pointerWorld.x
          const dy = my - this.pointerWorld.y
          const d2 = dx * dx + dy * dy
          if (d2 < 12) {
            const f = (3.4 - Math.sqrt(d2)) * 0.05
            mx += dx * f * 0.5
            mz -= dy * f * 0.2
          }
        }
        if (my < -18) { my = 22; mx = (Math.random() - 0.5) * 56 }
        if (mx > 30) mx -= 60
        // write segment (streak length scales with speed)
        const len = L * (sp / 18) * 0.55
        arr[i * 6] = mx; arr[i * 6 + 1] = my; arr[i * 6 + 2] = mz
        arr[i * 6 + 3] = mx - 0.12; arr[i * 6 + 4] = my + len; arr[i * 6 + 5] = mz
        meta[i * 4] = mx; meta[i * 4 + 1] = my; meta[i * 4 + 2] = mz
      }
      this.rainObj.geometry.attributes.position.needsUpdate = true
    }

    // ---- snow physics ----
    if (this.snowObj && this.snowObj.material.opacity > 0.01) {
      const arr = this.snowObj.geometry.attributes.position.array
      const meta = this.snowMeta
      const ph = this.snowPhases
      for (let i = 0; i < this.snowCount; i++) {
        const ix = i * 3
        meta[i * 4 + 1] -= meta[i * 4 + 3] * dt
        const turb = this.prefersReducedMotion ? 0.3 : 1
        meta[i * 4] += Math.sin(t * 0.9 + ph[i]) * 0.5 * turb * dt
        meta[i * 4 + 2] += Math.cos(t * 0.6 + ph[i] * 1.3) * 0.25 * turb * dt
        if (meta[i * 4 + 1] < -17) { meta[i * 4 + 1] = 21; meta[i * 4] = (Math.random() - 0.5) * 56 }
        arr[ix] = meta[i * 4]; arr[ix + 1] = meta[i * 4 + 1]; arr[ix + 2] = meta[i * 4 + 2]
      }
      this.snowObj.geometry.attributes.position.needsUpdate = true
    }

    // ---- stars twinkle independently ----
    this.starMats.forEach(mat => {
      const base = mat.userData.baseOpacity * this.state.starOpacity
      mat.opacity = base
      const n = mat.userData.phase.length
      // cheap per-star shimmer via size oscillation on alternating frames
      mat.size = mat.userData.baseSize * (1 + Math.sin(t * 1.7 + mat.id) * 0.06)
      void n
    })
    // rotate the whole star dome very slowly
    this.stars.rotation.y = t * 0.0022

    // ---- storm lightning: environmental illumination ----
    if (this.state.storm) {
      if (!this._boltTimer || t > this._boltTimer) {
        // schedule next strike
        this._boltTimer = t + 3 + Math.random() * 7
        this._boltSeq = 0.0
        if (!this.boltLight) {
          this.boltLight = new THREE.PointLight(0xdfe4ff, 0, 260, 1.4)
          this.boltLight.position.set((Math.random() - 0.5) * 80, 30, -60)
          this.scene.add(this.boltLight)
        }
        this.boltLight.position.set((Math.random() - 0.5) * 100, 26 + Math.random() * 18, -50 - Math.random() * 40)
      }
      if (this.boltLight) {
        // two-quick-pulse envelope then decay — cinematic, not strobing
        this._boltSeq = (this._boltSeq ?? 0) + dt
        const q = this._boltSeq
        const env = q < 0.08 ? 1 : q < 0.16 ? 0.25 : q < 0.3 ? 0.85 : Math.max(0, 0.85 * Math.exp(-(q - 0.3) * 6))
        this.boltLight.intensity = env * 340
      }
    } else if (this.boltLight) {
      this.boltLight.intensity = damp(this.boltLight.intensity, 0, 6, dt)
      if (this.boltLight.intensity < 0.5) {
        this.scene.remove(this.boltLight)
        this.boltLight.dispose?.()
        this.boltLight = null
        this._boltTimer = null
      }
    }

    this.renderer.render(this.scene, this.camera)
  }

  _easeInOut(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
  }

  _multiLerp(pts, t) {
    const segs = pts.length - 1
    const ft = clamp01(t) * segs
    const i = Math.min(Math.floor(ft), segs - 1)
    const local = ft - i
    // smooth within each segment
    const e = local * local * (3 - 2 * local)
    return pts[i].clone().lerp(pts[i + 1], e)
  }
}

function par2(scene) {
  return scene.prefersReducedMotion ? 0.3 : 1
}
