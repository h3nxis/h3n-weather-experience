import React from 'react'
import { codeInfo } from '../weatherCodes.js'
import { WeatherIcon, WindIcon, DropIcon, GaugeIcon, SunSmallIcon, SunriseIcon, SunsetIcon } from '../icons.jsx'

const fmtHour = (d) => {
  const h = d.getHours()
  if (h === 0) return '12 AM'
  if (h < 12) return `${h} AM`
  if (h === 12) return '12 PM'
  return `${h - 12} PM`
}
const fmtClock = (d) => d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })
const dirName = (d) => ['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'][Math.round(d / 22.5) % 16]
const uvLabel = v => v == null ? '' : v < 3 ? 'low' : v < 6 ? 'moderate' : v < 8 ? 'high' : v < 11 ? 'very high' : 'extreme'

/* ============ Stage shell — CollectUI-style expanding card ============ */
function Stage({ index, total, title, setRef, children }) {
  return (
    <article className="stage" ref={setRef} style={{ '--i': index }}>
      <header className="stage-head">
        <span className="stage-no">{String(index + 1).padStart(2, '0')}</span>
        <span className="stage-rule" />
        <span className="stage-title">{title}</span>
        <span className="stage-of">/ {String(total).padStart(2, '0')}</span>
      </header>
      <div className="stage-body">{children}</div>
    </article>
  )
}

/* ============ 01 · NOW ============ */
export function NowStage({ city, derived, unit, convertT, tUnit, shownTemp, shownInfo, activeH, setItemRef, index, total, tz }) {
  const feels = convertT(activeH ? activeH.temp : derived.cur.apparent_temperature)
  return (
    <Stage index={index} total={total} title="Now" setRef={setItemRef(index)}>
      <div className="now-grid">
        <div className="now-primary">
          <p className="now-city">{city.name}{city.country ? <span> · {city.country}</span> : null}</p>
          <div className="now-temp-row">
            <span className="now-temp">{shownTemp}</span>
            <span className="now-unit">{tUnit}</span>
          </div>
          <p className="now-cond">{shownInfo.label}</p>
          <p className="now-feels">Feels like {feels}{unit === 'f' ? '°F' : '°'} · {derived.isDay ? 'daylight' : 'after dark'}</p>
          <p className="now-meta">
            <span>{tz || 'local time'}</span>
            <span className="dot-sep">·</span>
            <span>{derived.lat ?? ''} {city.lat?.toFixed(2)}°, {city.lon?.toFixed(2)}°</span>
          </p>
        </div>
        <div className="now-visual" aria-hidden="true">
          <WeatherIcon type={shownInfo.icon} size={150} animated />
        </div>
      </div>
      <dl className="now-facts">
        <div><dt>Humidity</dt><dd>{Math.round(derived.cur.relative_humidity_2m)}%</dd></div>
        <div><dt>Wind</dt><dd>{Math.round(derived.cur.wind_speed_10m)} km/h {dirName(derived.cur.wind_direction_10m)}</dd></div>
        <div><dt>Cloud cover</dt><dd>{Math.round(derived.cur.cloud_cover ?? 0)}%</dd></div>
        <div><dt>Pressure</dt><dd>{Math.round(derived.cur.pressure_msl)} hPa</dd></div>
      </dl>
    </Stage>
  )
}

/* ============ 02 · NEXT 24 HOURS — temperature trajectory ============ */
export function HoursStage({ hours, convertT, setItemRef, index, total, activeHour, setActiveHour }) {
  const temps = hours.map(h => h.temp)
  const min = Math.min(...temps), max = Math.max(...temps)
  const range = max - min || 1
  const W = 640, H = 120
  const pts = hours.map((h, i) => {
    const x = (i / (hours.length - 1)) * (W - 24) + 12
    const y = H - 18 - ((h.temp - min) / range) * (H - 42)
    return [x, y]
  })
  const line = pts.map((p, i) => (i === 0 ? 'M' : 'L') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ')
  const area = line + ` L ${pts[pts.length - 1][0].toFixed(1)} ${H} L ${pts[0][0].toFixed(1)} ${H} Z`
  const nowIdx = hours.findIndex(h => h.time.getTime() >= Date.now() - 1800e3)
  return (
    <Stage index={index} total={total} title="Next 24 hours" setRef={setItemRef(index)}>
      <div className="traj-wrap">
        <svg viewBox={`0 0 ${W} ${H}`} className="traj-svg" preserveAspectRatio="none">
          <defs>
            <linearGradient id="trajFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="var(--accent)" stopOpacity="0.22" />
              <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[0.25, 0.5, 0.75].map(f => (
            <line key={f} x1="0" x2={W} y1={H * f} y2={H * f} stroke="currentColor" strokeOpacity="0.07" strokeWidth="1" />
          ))}
          <path d={area} fill="url(#trajFill)" stroke="none" />
          <path d={line} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" />
          {pts.map((p, i) => (
            <g key={i} className={`traj-pt ${activeHour === i ? 'sel' : ''} ${i === nowIdx ? 'is-now' : ''}`}
               onClick={() => setActiveHour(activeHour === i ? null : i)} role="button" tabIndex={-1}>
              <circle cx={p[0]} cy={p[1]} r={i === nowIdx ? 4.5 : 2.6} />
              {(i % 4 === 0 || i === nowIdx) && (
                <text x={p[0]} y={p[1] - 10} textAnchor="middle">{convertT(hours[i].temp)}°</text>
              )}
              {i % 4 === 0 && (
                <text x={p[0]} y={H - 3} textAnchor="middle" className="traj-time">{fmtHour(hours[i].time)}</text>
              )}
            </g>
          ))}
        </svg>
      </div>
      <div className="hours-legend">
        <span>Low {convertT(min)}°</span>
        <span>High {convertT(max)}°</span>
        {activeHour != null && hours[activeHour] && (
          <span className="legend-sel">
            {fmtHour(hours[activeHour].time)} — {codeInfo(hours[activeHour].code).label}, {hours[activeHour].pop}% precip
            {hours[activeHour].uv != null ? `, UV ${hours[activeHour].uv.toFixed(1)}` : ''}
          </span>
        )}
      </div>
      <div className="pop-strip" aria-label="Precipitation probability">
        {hours.map((h, i) => (
          <span key={i} className="pop-cell" style={{ '--v': h.pop / 100 }} title={`${fmtHour(h.time)} · ${h.pop}%`}>
            {h.pop > 30 ? h.pop : ''}
          </span>
        ))}
      </div>
    </Stage>
  )
}

/* ============ 03 · ATMOSPHERE — wind / humidity / pressure vector ============ */
export function AtmosphereStage({ derived, setItemRef, index, total }) {
  const c = derived.cur
  const gustRatio = Math.min((c.wind_gusts_10m ?? 0) / Math.max(c.wind_speed_10m, 1), 3)
  const deg = c.wind_direction_10m
  return (
    <Stage index={index} total={total} title="Atmosphere" setRef={setItemRef(index)}>
      <div className="atmo-grid">
        {/* wind rose */}
        <figure className="windrose" aria-label={`Wind ${Math.round(c.wind_speed_10m)} km/h from the ${dirName(deg)}`}>
          <svg viewBox="0 0 120 120">
            <circle cx="60" cy="60" r="46" fill="none" stroke="currentColor" strokeOpacity=".14" strokeWidth="1" />
            <circle cx="60" cy="60" r="30" fill="none" stroke="currentColor" strokeOpacity=".08" strokeWidth="1" strokeDasharray="2 4" />
            {['N','E','S','W'].map((d, i) => {
              const a = (i * 90 - 90) * Math.PI / 180
              return <text key={d} x={60 + Math.cos(a) * 55} y={60 + Math.sin(a) * 55 + 3.5} textAnchor="middle" className="wr-label">{d}</text>
            })}
            <g transform={`rotate(${deg} 60 60)`}>
              <path d="M60 26 L66 62 L60 56 L54 62 Z" fill="var(--accent)" />
              <path d="M60 94 L63 70 L60 73 L57 70 Z" fill="var(--accent)" opacity=".45" />
            </g>
          </svg>
          <figcaption>
            <strong>{Math.round(c.wind_speed_10m)}</strong>
            <span>km/h · {dirName(deg)} · {Math.round(deg)}°</span>
            <em>gusts {Math.round(c.wind_gusts_10m ?? 0)} km/h ({gustRatio.toFixed(1)}×)</em>
          </figcaption>
        </figure>

        <div className="atmo-metrics">
          <div className="am-row">
            <div className="am-head"><DropIcon size={15} /><span>Humidity</span></div>
            <div className="am-bar"><span style={{ width: `${Math.round(c.relative_humidity_2m)}%` }} /></div>
            <output>{Math.round(c.relative_humidity_2m)}%</output>
          </div>
          <div className="am-row">
            <div className="am-head"><GaugeIcon size={15} /><span>Pressure</span></div>
            <div className="am-bar"><span style={{ width: `${Math.round(((c.pressure_msl - 960) / 90) * 100)}%` }} /></div>
            <output>{Math.round(c.pressure_msl)} hPa</output>
          </div>
          <div className="am-row">
            <div className="am-head"><SunSmallIcon size={15} /><span>UV index</span></div>
            <div className="am-bar"><span style={{ width: `${Math.round(Math.min((derived.nextHours[0]?.uv ?? 0) / 11, 1) * 100)}%` }} /></div>
            <output>{Number(derived.nextHours[0]?.uv ?? 0).toFixed(1)} · {uvLabel(derived.nextHours[0]?.uv)}</output>
          </div>
          <div className="am-row">
            <div className="am-head"><WindIcon size={15} /><span>Gust ratio</span></div>
            <div className="am-bar"><span style={{ width: `${Math.round(Math.min(gustRatio / 3, 1) * 100)}%` }} /></div>
            <output>{gustRatio.toFixed(1)}× mean wind</output>
          </div>
        </div>
      </div>
    </Stage>
  )
}

/* ============ 04 · WEEK AHEAD ============ */
export function WeekStage({ daily, convertT, setItemRef, index, total }) {
  const gMin = Math.min(...daily.map(d => d.min))
  const gMax = Math.max(...daily.map(d => d.max))
  const span = gMax - gMin || 1
  return (
    <Stage index={index} total={total} title="Week ahead" setRef={setItemRef(index)}>
      <ol className="week-list">
        {daily.map((d, i) => {
          const left = ((d.min - gMin) / span) * 100
          const width = ((d.max - d.min) / span) * 100
          const info = codeInfo(d.code)
          return (
            <li className="week-row" key={i}>
              <span className="wk-day">{i === 0 ? 'Today' : d.date.toLocaleDateString('en-US', { weekday: 'long' }).slice(0, 3)}</span>
              <WeatherIcon type={info.icon} size={24} animated={false} />
              <span className="wk-pop">{d.pop > 20 ? `${d.pop}%` : ''}</span>
              <span className="wk-min">{convertT(d.min)}°</span>
              <span className="wk-track">
                <span className="wk-range" style={{ left: `${left}%`, width: `${width}%` }} />
                {i === 0 && <span className="wk-nowdot" style={{ left: `${left}%` }} />}
              </span>
              <span className="wk-max">{convertT(d.max)}°</span>
            </li>
          )
        })}
      </ol>
    </Stage>
  )
}

/* ============ 05 · SUN & UV — trajectory ============ */
export function SunStage({ derived, tz, setItemRef, index, total }) {
  const { sunrise, sunset } = derived
  const now = new Date()
  const totalMs = sunset - sunrise
  const pct = Math.max(0, Math.min(1, (now - sunrise) / totalMs))
  const W = 640, H = 130
  const arcPt = t => [10 + (W - 20) * t, H - 14 - Math.sin(t * Math.PI) * (H - 40)]
  const path = Array.from({ length: 41 }, (_, i) => arcPt(i / 40))
  const line = path.map((p, i) => (i === 0 ? 'M' : 'L') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ')
  const sunPos = arcPt(pct)
  const dayLenH = totalMs / 3600e3
  const uvNow = derived.nextHours[0]?.uv ?? 0
  return (
    <Stage index={index} total={total} title="Sun & UV" setRef={setItemRef(index)}>
      <div className="sunstage">
        <svg viewBox={`0 0 ${W} ${H}`} className="sun-svg">
          <path d={`${line} L ${W - 10} ${H - 14} L 10 ${H - 14} Z`} fill="var(--accent)" opacity="0.06" />
          <line x1="6" x2={W - 6} y1={H - 14} y2={H - 14} stroke="currentColor" strokeOpacity=".18" strokeWidth="1" />
          <path d={line} fill="none" stroke="var(--accent)" strokeWidth="2"
            strokeDasharray="600" strokeDashoffset={600 - pct * 600} strokeLinecap="round" />
          <path d={line} fill="none" stroke="currentColor" strokeOpacity=".14" strokeWidth="1.4" strokeDasharray="2 5" />
          <circle cx={sunPos[0]} cy={sunPos[1]} r="6.5" fill="var(--accent)" />
          <circle cx={sunPos[0]} cy={sunPos[1]} r="11" fill="none" stroke="var(--accent)" strokeOpacity=".4" />
          <text x="10" y={H - 2} className="sv-time">{fmtClock(sunrise)}</text>
          <text x={W - 10} y={H - 2} textAnchor="end" className="sv-time">{fmtClock(sunset)}</text>
        </svg>
        <dl className="sun-facts">
          <div><dt>Sunrise</dt><dd>{fmtClock(sunrise)}</dd></div>
          <div><dt>Sunset</dt><dd>{fmtClock(sunset)}</dd></div>
          <div><dt>Day length</dt><dd>{Math.floor(dayLenH)}h {Math.round((dayLenH % 1) * 60)}m</dd></div>
          <div><dt>UV now</dt><dd>{Number(uvNow).toFixed(1)} · {uvLabel(uvNow)}</dd></div>
          <div><dt>UV max today</dt><dd>{Number(derived.daily[0]?.uvMax ?? 0).toFixed(1)}</dd></div>
        </dl>
      </div>
    </Stage>
  )
}

/* ============ Editorial progress marker (replaces scrollbar) ============ */
export function RailProgress({ count, activeIndex, onJump }) {
  return (
    <nav className="rail-progress" aria-label="Sections">
      {Array.from({ length: count }, (_, i) => (
        <button
          key={i}
          className={`rp-dot ${i === activeIndex ? 'on' : ''}`}
          onClick={() => onJump(i)}
          aria-label={`Go to section ${i + 1}`}
        >
          <span>{String(i + 1).padStart(2, '0')}</span>
        </button>
      ))}
    </nav>
  )
}
