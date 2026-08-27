import * as THREE from 'three'

const cache = new Map()

function canvas(size) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  return c
}

/** Soft radial glow — for sun halo, star points, moisture motes. */
export function glowTexture(inner = 'rgba(255,255,255,1)', midStop = 0.4) {
  const key = `glow:${inner}:${midStop}`
  if (cache.has(key)) return cache.get(key)
  const c = canvas(128)
  const ctx = c.getContext('2d')
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, inner)
  g.addColorStop(midStop, inner.replace(/[\d.]+\)$/, '0.28)'))
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  cache.set(key, tex)
  return tex
}

/**
 * Procedural cumulus cloud puff — irregular soft alpha built from
 * stacked fbm-ish radial blobs so silhouettes are never circular.
 */
export function cloudPuffTexture(seed = 1, tint = '255,255,255') {
  const key = `puff:${seed}:${tint}`
  if (cache.has(key)) return cache.get(key)
  const S = 256
  const c = canvas(S)
  const ctx = c.getContext('2d')
  let s = seed * 9301 + 49297
  const rand = () => { s = (s * 9301 + 49297) % 233280; return s / 233280 }

  // base density field: many overlapping soft blobs biased to lower-center
  const blobs = 14 + Math.floor(rand() * 8)
  for (let i = 0; i < blobs; i++) {
    const bx = S * (0.5 + (rand() - 0.5) * 0.62)
    const by = S * (0.58 + (rand() - 0.5) * 0.42)
    const br = S * (0.10 + rand() * 0.16)
    const g = ctx.createRadialGradient(bx, by, 0, bx, by, br)
    const a = 0.10 + rand() * 0.14
    g.addColorStop(0, `rgba(${tint},${a})`)
    g.addColorStop(0.6, `rgba(${tint},${a * 0.45})`)
    g.addColorStop(1, `rgba(${tint},0)`)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, S, S)
  }

  // flatten bottom slightly (clouds have a base)
  const flat = ctx.createLinearGradient(0, S * 0.72, 0, S)
  flat.addColorStop(0, 'rgba(0,0,0,0)')
  flat.addColorStop(1, 'rgba(0,0,0,0.55)')
  ctx.globalCompositeOperation = 'destination-out'
  ctx.fillStyle = flat
  ctx.fillRect(0, 0, S, S)
  ctx.globalCompositeOperation = 'source-over'

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  cache.set(key, tex)
  return tex
}

/** Wispy cirrus streak — long horizontal soft band. */
export function cirrusTexture(seed = 2, tint = '255,255,255') {
  const key = `cirrus:${seed}:${tint}`
  if (cache.has(key)) return cache.get(key)
  const W = 512, H = 128
  const c = document.createElement('canvas')
  c.width = W; c.height = H
  const ctx = c.getContext('2d')
  let s = seed * 7919 + 17
  const rand = () => { s = (s * 9301 + 49297) % 233280; return s / 233280 }
  const bands = 5 + Math.floor(rand() * 4)
  for (let i = 0; i < bands; i++) {
    const y = H * (0.3 + rand() * 0.45)
    const h = H * (0.05 + rand() * 0.1)
    const g = ctx.createLinearGradient(0, y - h, 0, y + h)
    const a = 0.05 + rand() * 0.09
    g.addColorStop(0, `rgba(${tint},0)`)
    g.addColorStop(0.5, `rgba(${tint},${a})`)
    g.addColorStop(1, `rgba(${tint},0)`)
    ctx.fillStyle = g
    ctx.fillRect(0, y - h, W, h * 2)
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  cache.set(key, tex)
  return tex
}

/** Vertical rain streak — thin elongated soft line for LineSegments/Points. */
export function rainStreakTexture() {
  const key = 'rainStreak'
  if (cache.has(key)) return cache.get(key)
  const W = 16, H = 128
  const c = document.createElement('canvas')
  c.width = W; c.height = H
  const ctx = c.getContext('2d')
  const g = ctx.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, 'rgba(190,215,240,0)')
  g.addColorStop(0.35, 'rgba(190,215,240,0.55)')
  g.addColorStop(0.9, 'rgba(200,225,250,0.9)')
  g.addColorStop(1, 'rgba(210,230,250,0)')
  ctx.fillStyle = g
  ctx.fillRect(W * 0.35, 0, W * 0.3, H)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  cache.set(key, tex)
  return tex
}

/** Soft snowflake — irregular six-point hint, not a plain disc. */
export function snowflakeTexture(seed = 3) {
  const key = `flake:${seed}`
  if (cache.has(key)) return cache.get(key)
  const S = 64
  const c = canvas(S)
  const ctx = c.getContext('2d')
  const cx = S / 2, cy = S / 2
  // soft core
  let g = ctx.createRadialGradient(cx, cy, 0, cx, cy, S * 0.32)
  g.addColorStop(0, 'rgba(255,255,255,0.9)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, S, S)
  // faint crystal arms
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'
  ctx.lineWidth = 1.4
  const arms = 6
  for (let i = 0; i < arms; i++) {
    const a = (i / arms) * Math.PI * 2
    ctx.beginPath()
    ctx.moveTo(cx, cy)
    ctx.lineTo(cx + Math.cos(a) * S * 0.34, cy + Math.sin(a) * S * 0.34)
    ctx.stroke()
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  cache.set(key, tex)
  return tex
}

export function disposeTextureCache() {
  cache.forEach(tex => tex.dispose())
  cache.clear()
}
