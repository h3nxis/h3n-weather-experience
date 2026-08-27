import React from 'react'

const S = 48

export function WeatherIcon({ type, size = S, animated = true }) {
  const anim = animated
  const common = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' }

  const Sun = (
    <g>
      <circle cx="32" cy="32" r="10" fill="#ffd35c" stroke="#ffb020" strokeWidth="2">
        {anim && <animate attributeName="r" values="10;10.8;10" dur="3s" repeatCount="indefinite" />}
      </circle>
      <g stroke="#ffc233" strokeWidth="2.6" {...common}>
        {[0, 45, 90, 135, 180, 225, 270, 315].map(a => {
          const rad = (a * Math.PI) / 180
          const x1 = 32 + Math.cos(rad) * 14, y1 = 32 + Math.sin(rad) * 14
          const x2 = 32 + Math.cos(rad) * 18, y2 = 32 + Math.sin(rad) * 18
          return <line key={a} x1={x1} y1={y1} x2={x2} y2={y2}>
            {anim && <animate attributeName="opacity" values="1;.5;1" dur="3s" repeatCount="indefinite" />}
          </line>
        })}
      </g>
    </g>
  )

  const CloudShape = ({ fill, dx = 0, dy = 0, opacity = 1, children }) => (
    <g transform={`translate(${dx} ${dy})`} opacity={opacity}>
      <path
        d="M22 42 a9 9 0 0 1 -1 -17.9 A12 12 0 0 1 44 27 a7.5 7.5 0 0 1 1 15 Z"
        fill={fill}
      />
      {children}
    </g>
  )

  const icons = {
    sun: Sun,
    'sun-cloud': (
      <g>
        <circle cx="40" cy="20" r="8" fill="#ffd35c" stroke="#ffb020" strokeWidth="2" />
        <CloudShape fill="#dfe9f5" dy={6}>
          {anim && (
            <animateTransform attributeName="transform" type="translate" values="0 6;3 6;0 6" dur="4s" repeatCount="indefinite" additive="sum" />
          )}
        </CloudShape>
      </g>
    ),
    cloud: (
      <g>
        <CloudShape fill="#b9c6d8" dy={-2} opacity={0.75} dx={-3} />
        <CloudShape fill="#e6edf6" dy={8}>
          {anim && <animateTransform attributeName="transform" type="translate" values="0 8;3 8;0 8" dur="5s" repeatCount="indefinite" additive="sum" />}
        </CloudShape>
      </g>
    ),
    fog: (
      <g>
        <CloudShape fill="#cfd6de" dy={-4} />
        <g stroke="#eef2f6" strokeWidth="3" strokeLinecap="round" opacity="0.85">
          <line x1="16" y1="46" x2="46" y2="46">{anim && <animate attributeName="opacity" values=".9;.3;.9" dur="3s" repeatCount="indefinite" />}</line>
          <line x1="20" y1="52" x2="52" y2="52">{anim && <animate attributeName="opacity" values=".5;.9;.5" dur="3.4s" repeatCount="indefinite" />}</line>
          <line x1="24" y1="58" x2="44" y2="58">{anim && <animate attributeName="opacity" values=".9;.4;.9" dur="3.8s" repeatCount="indefinite" />}</line>
        </g>
      </g>
    ),
    drizzle: (
      <g>
        <CloudShape fill="#c3cedb" dy={-4} />
        <g stroke="#7db8e8" strokeWidth="2.6" {...common}>
          {[26, 34, 42].map((x, i) => (
            <line key={x} x1={x} y1="44" x2={x - 2} y2="50">
              {anim && <animate attributeName="opacity" values="0;1;0" dur="1.2s" begin={`${i * 0.3}s`} repeatCount="indefinite" />}
            </line>
          ))}
        </g>
      </g>
    ),
    rain: (
      <g>
        <CloudShape fill="#aab9cc" dy={-4} />
        <g stroke="#5aa7e0" strokeWidth="2.8" {...common}>
          {[24, 32, 40, 48].map((x, i) => (
            <line key={x} x1={x} y1="43" x2={x - 3} y2="51">
              {anim && <animate attributeName="opacity" values="0;1;0" dur="1s" begin={`${i * 0.22}s`} repeatCount="indefinite" />}
            </line>
          ))}
        </g>
      </g>
    ),
    sleet: (
      <g>
        <CloudShape fill="#b5c2d3" dy={-4} />
        <g strokeWidth="2.6" {...common}>
          {[26, 38].map((x, i) => (
            <line key={x} x1={x} y1="44" x2={x - 2} y2="50" stroke="#5aa7e0">
              {anim && <animate attributeName="opacity" values="0;1;0" dur="1.1s" begin={`${i * 0.25}s`} repeatCount="indefinite" />}
            </line>
          ))}
          {[32, 44].map((x, i) => (
            <g key={'f' + x} transform={`translate(${x} 47)`}>
              <circle r="1.8" fill="#dff0fc">
                {anim && <animate attributeName="opacity" values="0;1;0" dur="1.3s" begin={`${i * 0.3 + 0.15}s`} repeatCount="indefinite" />}
              </circle>
            </g>
          ))}
        </g>
      </g>
    ),
    snow: (
      <g>
        <CloudShape fill="#ccd8e6" dy={-4} />
        {[24, 33, 42].map((x, i) => (
          <g key={x} transform={`translate(${x} 47)`} stroke="#eaf4ff" strokeWidth="2" strokeLinecap="round">
            <line x1="-3" y1="0" x2="3" y2="0" />
            <line x1="-1.5" y1="-2.6" x2="1.5" y2="2.6" />
            <line x1="-1.5" y1="2.6" x2="1.5" y2="-2.6" />
            {anim && (
              <animateTransform attributeName="transform" type="translate"
                values={`${x} 47;${x - 2} 55;${x - 3} 60`} dur="1.8s" begin={`${i * 0.4}s`} repeatCount="indefinite" additive="replace" />
            )}
            {anim && <animate attributeName="opacity" values="0;1;0" dur="1.8s" begin={`${i * 0.4}s`} repeatCount="indefinite" />}
          </g>
        ))}
      </g>
    ),
    storm: (
      <g>
        <CloudShape fill="#8d99b0" dy={-4} />
        <path d="M34 40 L28 50 h6 l-4 10 10 -13 h-6 l4 -7 Z" fill="#ffd23e">
          {anim && <animate attributeName="opacity" values="1;.3;1;.8;1" dur="1.6s" repeatCount="indefinite" />}
        </path>
        <g stroke="#5aa7e0" strokeWidth="2.4" {...common}>
          <line x1="22" y1="43" x2="20" y2="49">
            {anim && <animate attributeName="opacity" values="0;1;0" dur="1.2s" begin="0.3s" repeatCount="indefinite" />}
          </line>
          <line x1="46" y1="43" x2="44" y2="49">
            {anim && <animate attributeName="opacity" values="0;1;0" dur="1.2s" begin="0.7s" repeatCount="indefinite" />}
          </line>
        </g>
      </g>
    )
  }

  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" style={{ display: 'block' }}>
      {icons[type] || icons.sun}
    </svg>
  )
}

export function MoonIcon({ size = 20 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
    </svg>
  )
}

export function SearchIcon({ size = 18 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="11" cy="11" r="7" />
      <line x1="21" y1="21" x2="16.5" y2="16.5" />
    </svg>
  )
}

export function PinIcon({ size = 18 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  )
}

export function WindIcon({ size = 18 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M3 8h9a3 3 0 1 0-3-3" />
      <path d="M3 12h13a3 3 0 1 1-3 3" />
      <path d="M3 16h6" />
    </svg>
  )
}

export function DropIcon({ size = 18 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2.7S6 10 6 14a6 6 0 0 0 12 0c0-4-6-11.3-6-11.3Z" />
    </svg>
  )
}

export function GaugeIcon({ size = 18 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M4 14a8 8 0 1 1 16 0" />
      <line x1="12" y1="14" x2="15.5" y2="9" />
    </svg>
  )
}

export function SunSmallIcon({ size = 18 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="12" cy="12" r="4" />
      <line x1="12" y1="2" x2="12" y2="4" /><line x1="12" y1="20" x2="12" y2="22" />
      <line x1="4" y1="12" x2="2" y2="12" /><line x1="22" y1="12" x2="20" y2="12" />
      <line x1="5.6" y1="5.6" x2="7" y2="7" /><line x1="17" y1="17" x2="18.4" y2="18.4" />
      <line x1="5.6" y1="18.4" x2="7" y2="17" /><line x1="17" y1="7" x2="18.4" y2="5.6" />
    </svg>
  )
}

export function SunriseIcon({ size = 18 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M8 18a4 4 0 0 1 8 0" />
      <line x1="12" y1="8" x2="12" y2="4" /><polyline points="9 6 12 3 15 6" />
      <line x1="3" y1="18" x2="5" y2="18" /><line x1="19" y1="18" x2="21" y2="18" />
      <line x1="2" y1="22" x2="22" y2="22" />
    </svg>
  )
}

export function SunsetIcon({ size = 18 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M8 18a4 4 0 0 1 8 0" />
      <line x1="12" y1="4" x2="12" y2="8" /><polyline points="9 6 12 9 15 6" />
      <line x1="3" y1="18" x2="5" y2="18" /><line x1="19" y1="18" x2="21" y2="18" />
      <line x1="2" y1="22" x2="22" y2="22" />
    </svg>
  )
}

export function UvIcon({ size = 18 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="12" cy="12" r="5" />
      <path d="M12 3v1M12 20v1M3 12h1M20 12h1M5.6 5.6l.7.7M17.7 17.7l.7.7M5.6 18.4l.7-.7M17.7 6.3l.7-.7" />
    </svg>
  )
}

export function RefreshIcon({ size = 18 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12a9 9 0 1 1-2.64-6.36" />
      <polyline points="21 3 21 9 15 9" />
    </svg>
  )
}

export function CloseIcon({ size = 16 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
      <line x1="5" y1="5" x2="19" y2="19" /><line x1="19" y1="5" x2="5" y2="19" />
    </svg>
  )
}

export function ArrowIcon({ size = 16 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="19" x2="12" y2="5" />
      <polyline points="5 12 12 5 19 12" />
    </svg>
  )
}
