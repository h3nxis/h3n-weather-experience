export const WEATHER_CODES = {
  0:  { label: 'Clear sky',        icon: 'sun',       theme: 'clear' },
  1:  { label: 'Mainly clear',     icon: 'sun-cloud', theme: 'clear' },
  2:  { label: 'Partly cloudy',    icon: 'sun-cloud', theme: 'partly' },
  3:  { label: 'Overcast',         icon: 'cloud',     theme: 'cloudy' },
  45: { label: 'Fog',              icon: 'fog',       theme: 'fog' },
  48: { label: 'Rime fog',         icon: 'fog',       theme: 'fog' },
  51: { label: 'Light drizzle',    icon: 'drizzle',   theme: 'rain' },
  53: { label: 'Drizzle',          icon: 'drizzle',   theme: 'rain' },
  55: { label: 'Heavy drizzle',    icon: 'drizzle',   theme: 'rain' },
  56: { label: 'Freezing drizzle', icon: 'sleet',     theme: 'rain' },
  57: { label: 'Freezing drizzle', icon: 'sleet',     theme: 'rain' },
  61: { label: 'Light rain',       icon: 'rain',      theme: 'rain' },
  63: { label: 'Rain',             icon: 'rain',      theme: 'rain' },
  65: { label: 'Heavy rain',       icon: 'rain',      theme: 'storm' },
  66: { label: 'Freezing rain',    icon: 'sleet',     theme: 'rain' },
  67: { label: 'Freezing rain',    icon: 'sleet',     theme: 'rain' },
  71: { label: 'Light snow',       icon: 'snow',      theme: 'snow' },
  73: { label: 'Snow',             icon: 'snow',      theme: 'snow' },
  75: { label: 'Heavy snow',       icon: 'snow',      theme: 'snow' },
  77: { label: 'Snow grains',      icon: 'snow',      theme: 'snow' },
  80: { label: 'Light showers',    icon: 'rain',      theme: 'rain' },
  81: { label: 'Showers',          icon: 'rain',      theme: 'rain' },
  82: { label: 'Violent showers',  icon: 'storm',     theme: 'storm' },
  85: { label: 'Snow showers',     icon: 'snow',      theme: 'snow' },
  86: { label: 'Heavy snow showers', icon: 'snow',    theme: 'snow' },
  95: { label: 'Thunderstorm',     icon: 'storm',     theme: 'storm' },
  96: { label: 'Storm with hail',  icon: 'storm',     theme: 'storm' },
  99: { label: 'Severe hailstorm', icon: 'storm',     theme: 'storm' }
}

export function codeInfo(code) {
  return WEATHER_CODES[code] || { label: 'Unknown', icon: 'sun', theme: 'clear' }
}

export const THEMES = {
  clear: {
    name: 'Clear',
    sky: ['#1a3a6b', '#2d6da8', '#e8935a'],
    accent: '#ffb35c',
    accent2: '#ffd98a',
    glow: '#ff9d45'
  },
  partly: {
    name: 'Partly cloudy',
    sky: ['#16294d', '#3b6ea5', '#7fb2d9'],
    accent: '#8ec9f5',
    accent2: '#c4e2fa',
    glow: '#6db3e8'
  },
  cloudy: {
    name: 'Cloudy',
    sky: ['#232b3d', '#4a5670', '#8b97ad'],
    accent: '#aebdd4',
    accent2: '#d7deeb',
    glow: '#93a3bd'
  },
  fog: {
    name: 'Foggy',
    sky: ['#2a3038', '#57616e', '#9aa4af'],
    accent: '#c3cbd4',
    accent2: '#e4e9ee',
    glow: '#aab3bd'
  },
  rain: {
    name: 'Rainy',
    sky: ['#101b30', '#24405e', '#3f6a8f'],
    accent: '#6fc3e8',
    accent2: '#a8ddf5',
    glow: '#4aa8dc'
  },
  storm: {
    name: 'Storm',
    sky: ['#0c0f1d', '#252a45', '#443c66'],
    accent: '#b39ddb',
    accent2: '#dcc9ff',
    glow: '#8e6fd8'
  },
  snow: {
    name: 'Snow',
    sky: ['#28324a', '#52688c', '#b8cade'],
    accent: '#dceafc',
    accent2: '#ffffff',
    glow: '#aac6e8'
  },
  night: {
    name: 'Night',
    sky: ['#05060f', '#141a33', '#2a3358'],
    accent: '#8f9fe8',
    accent2: '#c3cdfa',
    glow: '#6474d8'
  }
}

export const AQI_LABELS = {
  1: { text: 'Good', color: '#4ade80' },
  2: { text: 'Fair', color: '#a3e635' },
  3: { text: 'Moderate', color: '#facc15' },
  4: { text: 'Poor', color: '#fb923c' },
  5: { text: 'Very poor', color: '#f87171' }
}
