import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { searchCities, fetchWeather, reverseGeocode, DEFAULT_CITY } from './api.js'
import { codeInfo } from './weatherCodes.js'
import { useWeatherScene } from './hooks/useWeatherScene.js'
import { useScrollStage } from './hooks/useScrollStage.js'
import {
  NowStage, HoursStage, AtmosphereStage, WeekStage, SunStage, RailProgress
} from './components/WeatherRail.jsx'
import { SearchIcon, PinIcon, RefreshIcon, CloseIcon } from './icons.jsx'

const STORE_KEY = 'h3n-weather-v2'
const RECENT_KEY = 'h3n-recent-v2'
const UNIT_KEY = 'h3n-unit-v2'

const loadJSON = (key, fallback) => {
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback } catch { return fallback }
}

const STAGES = ['Now', 'Next 24 hours', 'Atmosphere', 'Week ahead', 'Sun & UV']

export default function App() {
  const [city, setCity] = useState(() => loadJSON(STORE_KEY, DEFAULT_CITY))
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [unit, setUnit] = useState(() => loadJSON(UNIT_KEY, 'c'))
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [searching, setSearching] = useState(false)
  const [showSearch, setShowSearch] = useState(false)
  const [recent, setRecent] = useState(() => loadJSON(RECENT_KEY, []))
  const [activeHour, setActiveHour] = useState(null)
  const [phase, setPhase] = useState('boot') // boot → entrance → live
  const [bootLine, setBootLine] = useState('LOCATING ATMOSPHERE')
  const [ready, setReady] = useState(false) // data + scene ready

  const searchRef = useRef(null)
  const debounceRef = useRef(null)
  const abortRef = useRef(null)

  /* ---- persistent Three.js scene ---- */
  const { containerRef, sceneRef } = useWeatherScene((scene) => {
    sceneRef.current = scene
    // boot atmosphere: dark, sparse, mysterious
    scene.setCondition('night', false)
  })

  useEffect(() => { localStorage.setItem(STORE_KEY, JSON.stringify(city)) }, [city])
  useEffect(() => { localStorage.setItem(UNIT_KEY, JSON.stringify(unit)) }, [unit])
  useEffect(() => { localStorage.setItem(RECENT_KEY, JSON.stringify(recent)) }, [recent])

  /* ---- data ---- */
  const load = useCallback(async (c) => {
    setError(null); setActiveHour(null); setReady(false)
    try {
      const d = await fetchWeather(c.lat, c.lon, c.timezone)
      setData(d)
    } catch {
      setError('Could not reach the sky. Check your connection and try again.')
      setReady(true)
    }
  }, [])

  useEffect(() => { load(city) }, [city, load])

  /* ---- derived forecast ---- */
  const derived = useMemo(() => {
    if (!data) return null
    const cur = data.current
    const isDay = cur.is_day === 1
    const info = codeInfo(cur.weather_code)
    const hours = data.hourly.time.map((t, i) => ({
      time: new Date(t),
      temp: data.hourly.temperature_2m[i],
      code: data.hourly.weather_code[i],
      pop: data.hourly.precipitation_probability?.[i] ?? 0,
      uv: data.hourly.uv_index?.[i],
      isDay: data.hourly.is_day?.[i] === 1
    }))
    const nowIdx = Math.max(0, hours.findIndex(h => h.time.getTime() >= Date.now() - 3600e3))
    const nextHours = hours.slice(nowIdx, nowIdx + 24)
    return {
      cur, isDay, info, hours, nextHours,
      daily: data.daily.time.map((t, i) => ({
        date: new Date(t),
        code: data.daily.weather_code[i],
        max: data.daily.temperature_2m_max[i],
        min: data.daily.temperature_2m_min[i],
        pop: data.daily.precipitation_probability_max?.[i] ?? 0,
        uvMax: data.daily.uv_index_max?.[i]
      })),
      sunrise: new Date(data.daily.sunrise[0]),
      sunset: new Date(data.daily.sunset[0]),
      timezone: data.timezone
    }
  }, [data])

  /* ---- drive the scene from real weather ---- */
  useEffect(() => {
    const scene = sceneRef.current
    if (!scene || !derived) return
    scene.setCondition(derived.info.theme, derived.isDay)
  }, [derived?.info.theme, derived?.info.icon, derived?.isDay]) // eslint-disable-line

  /* ---- boot → entrance → live ---- */
  useEffect(() => {
    if (phase !== 'boot') return
    const lines = ['LOCATING ATMOSPHERE', city.name.toUpperCase()]
    let li = 0
    const iv = setInterval(() => { li = (li + 1) % lines.length; setBootLine(lines[li]) }, 1400)
    return () => clearInterval(iv)
  }, [phase, city.name])

  useEffect(() => {
    if (phase === 'boot' && derived) {
      const scene = sceneRef.current
      // let the real condition begin tinting the world before the camera moves
      scene?.setCondition(derived.info.theme, derived.isDay)
      const to = setTimeout(() => {
        setPhase('entrance')
        const s = sceneRef.current
        if (s) {
          s.onFlightDone = () => setPhase('live')
          s.startEntrance(2.6)
          // safety net in case rAF is throttled
          setTimeout(() => setPhase(p => (p === 'entrance' ? 'live' : p)), 4200)
        } else {
          setPhase('live')
        }
      }, 650)
      return () => clearTimeout(to)
    }
  }, [phase, derived]) // eslint-disable-line

  const pickCity = useCallback((c) => {
    setCity(c)
    setRecent(prev => {
      const filtered = prev.filter(p => p.id !== c.id)
      return [c, ...filtered].slice(0, 6)
    })
    setQuery(''); setResults([]); setShowSearch(false)
    if (phase === 'live') {
      const s = sceneRef.current
      if (s) s.startCityTransition(1.1)
    }
  }, [phase])

  /* ---- search ---- */
  useEffect(() => {
    if (showSearch && searchRef.current) searchRef.current.focus()
  }, [showSearch])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === '/' && !showSearch && phase === 'live') { e.preventDefault(); setShowSearch(true) }
      if (e.key === 'Escape') setShowSearch(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [showSearch, phase])

  const doSearch = (q) => {
    setQuery(q)
    clearTimeout(debounceRef.current)
    if (!q.trim()) { setResults([]); setSearching(false); return }
    setSearching(true)
    debounceRef.current = setTimeout(async () => {
      abortRef.current?.abort()
      abortRef.current = new AbortController()
      try { setResults(await searchCities(q)) } catch { setResults([]) }
      finally { setSearching(false) }
    }, 250)
  }

  const useMyLocation = () => {
    if (!navigator.geolocation) return setError('Geolocation is not available.')
    setShowSearch(false)
    navigator.geolocation.getCurrentPosition(async pos => {
      const info = await reverseGeocode(pos.coords.latitude, pos.coords.longitude)
      pickCity({ id: 'geo', name: info.name, country: info.country, admin1: info.admin1, lat: pos.coords.latitude, lon: pos.coords.longitude, timezone: null })
    }, () => setError('Location permission was denied.'), { timeout: 10000 })
  }

  /* ---- units & display ---- */
  const convertT = (c) => unit === 'c' ? Math.round(c) : Math.round(c * 9 / 5 + 32)
  const tUnit = unit === 'c' ? '°' : '°F'
  const activeH = derived && activeHour != null ? derived.nextHours[activeHour] : null
  const shownTemp = activeH ? convertT(activeH.temp) : derived ? convertT(derived.cur.temperature_2m) : '--'
  const shownInfo = activeH ? codeInfo(activeH.code) : derived?.info

  /* ---- scroll stage system ---- */
  const { railRef, activeIndex, scrollToStage, setItemRef } = useScrollStage(STAGES.length)

  // feed scroll progress to the scene for gentle camera drift
  useEffect(() => {
    sceneRef.current?.setScrollProgress(activeIndex / Math.max(STAGES.length - 1, 1))
  }, [activeIndex])

  // CSS art-direction vars from real condition
  const themeVars = useMemo(() => {
    if (!derived) return {}
    const map = {
      clear:  { accent: '#d9b06c', ink: '#10151f' },
      partly: { accent: '#8fb4d4', ink: '#0f141d' },
      cloudy: { accent: '#9aa4b2', ink: '#101318' },
      fog:    { accent: '#a8adb5', ink: '#101215' },
      rain:   { accent: '#7fa3bd', ink: '#0d1219' },
      storm:  { accent: '#8d87b0', ink: '#0a0c13' },
      snow:   { accent: '#c2cedd', ink: '#11151d' },
      night:  { accent: '#93a4c9', ink: '#070a12' }
    }
    const m = map[derived.info.theme] || map.clear
    const final = (!derived.isDay && (derived.info.theme === 'clear' || derived.info.theme === 'partly')) ? map.night : m
    return { '--accent': final.accent, '--ink': final.ink }
  }, [derived])

  const live = phase === 'live'

  return (
    <div className={`app phase-${phase}`} style={themeVars}>
      {/* persistent 3D world */}
      <div className="scene-layer" ref={containerRef} aria-hidden="true" />
      <div className="vignette" aria-hidden="true" />

      {/* ===== BOOT: typography inside the 3D world ===== */}
      {phase !== 'live' && (
        <div className={`boot ${phase}`}>
          <div className="boot-inner">
            <p className="boot-brand">H3N WEATHER</p>
            <p className="boot-line">{error ? 'SIGNAL LOST' : bootLine}</p>
            {derived && !error && (
              <p className="boot-city">
                {city.name.toUpperCase()}
                <span> · {city.lat?.toFixed(1)}°N {city.lon?.toFixed(1)}°E</span>
              </p>
            )}
            <span className={`boot-tick ${derived ? 'ok' : ''}`} aria-hidden="true" />
          </div>
        </div>
      )}

      {/* ===== HEADER ===== */}
      <header className={`topbar ${live ? 'on' : ''}`}>
        <span className="brand">H3N<em>Weather</em></span>
        <div className="topbar-actions">
          <button className="chip" onClick={() => setUnit(u => u === 'c' ? 'f' : 'c')} aria-label="Toggle temperature unit">
            °{unit.toUpperCase()}
          </button>
          <button className="chip" onClick={() => load(city)} aria-label="Refresh">
            <RefreshIcon size={15} />
          </button>
          <button className={`chip ${showSearch ? 'on' : ''}`} onClick={() => setShowSearch(s => !s)} aria-label="Search cities">
            <SearchIcon size={15} />
            <kbd>/</kbd>
          </button>
        </div>
      </header>

      {/* ===== SEARCH OVERLAY ===== */}
      {showSearch && (
        <div className="search-layer" role="dialog" aria-modal="true" aria-label="Search city">
          <div className="search-scrim" onClick={() => setShowSearch(false)} />
          <div className="search-panel">
            <div className="search-row">
              <SearchIcon size={17} />
              <input
                ref={searchRef}
                value={query}
                onChange={e => doSearch(e.target.value)}
                placeholder="Search any city on Earth…"
                spellCheck="false"
                autoComplete="off"
              />
              {query && <button className="clear" onClick={() => doSearch('')} aria-label="Clear"><CloseIcon size={14} /></button>}
              <button className="esc" onClick={() => setShowSearch(false)}>ESC</button>
            </div>
            {!query && (
              <>
                <button className="geo-row" onClick={useMyLocation}>
                  <span className="geo-dot"><PinIcon size={15} /></span>
                  <span><b>Use my location</b><small>precise local conditions</small></span>
                </button>
                {recent.length > 0 && (
                  <div className="search-group">
                    <p className="group-label">RECENT</p>
                    {recent.map(c => (
                      <button key={c.id} className="city-row" onClick={() => pickCity(c)}>
                        <span className="cr-name">{c.name}</span>
                        <span className="cr-sub">{c.country || c.admin1}</span>
                        {c.id === city.id && <span className="cr-now">current</span>}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
            {query && (
              <div className="search-group">
                {searching && <p className="group-label">SEARCHING…</p>}
                {!searching && results.length === 0 && <p className="group-label">NO MATCHES</p>}
                {results.map(c => (
                  <button key={c.id} className="city-row" onClick={() => pickCity(c)}>
                    <span className="cr-name">{c.name}</span>
                    <span className="cr-sub">{[c.admin1, c.country].filter(Boolean).join(' · ')}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===== HERO READOUT over the scene (desktop) ===== */}
      {live && derived && !error && (
        <section className={`hero ${live ? 'on' : ''}`} aria-live="polite">
          <p className="hero-city">{city.name}<span>{city.country}</span></p>
          <p className="hero-temp">{shownTemp}<span className="hero-unit">{tUnit}</span></p>
          <p className="hero-cond">{shownInfo.label}</p>
          <p className="hero-feels">
            Feels {convertT(activeH ? activeH.temp : derived.cur.apparent_temperature)}{unit === 'f' ? '°F' : '°'}
          </p>
        </section>
      )}

      {error && live && (
        <div className="error-note">
          <p>{error}</p>
          <button className="chip" onClick={() => load(city)}>Retry</button>
        </div>
      )}

      {/* ===== WEATHER RAIL (right, CollectUI scroll stages) ===== */}
      <main className={`rail ${live ? 'on' : ''}`} aria-label="Weather details">
        {derived && !error && (
          <RailProgress count={STAGES.length} activeIndex={activeIndex} onJump={scrollToStage} />
        )}
        <div className="rail-scroll" ref={railRef} id="railScroll">
          {derived && !error && (
            <>
              <NowStage
                city={city} derived={derived} unit={unit} convertT={convertT} tUnit={tUnit}
                shownTemp={shownTemp} shownInfo={shownInfo} activeH={activeH} tz={derived.timezone}
                setItemRef={setItemRef} index={0} total={STAGES.length}
              />
              <HoursStage
                hours={derived.nextHours} convertT={convertT}
                activeHour={activeHour} setActiveHour={setActiveHour}
                setItemRef={setItemRef} index={1} total={STAGES.length}
              />
              <AtmosphereStage derived={derived} setItemRef={setItemRef} index={2} total={STAGES.length} />
              <WeekStage daily={derived.daily} convertT={convertT} setItemRef={setItemRef} index={3} total={STAGES.length} />
              <SunStage derived={derived} tz={derived.timezone} setItemRef={setItemRef} index={4} total={STAGES.length} />
              <footer className="rail-foot">
                <span>OPEN-METO</span>
                <span>{city.lat?.toFixed(2)}°, {city.lon?.toFixed(2)}°</span>
                <span>{derived.timezone || 'LOCAL'}</span>
              </footer>
            </>
          )}
        </div>
      </main>
    </div>
  )
}
