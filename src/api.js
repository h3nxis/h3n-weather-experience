const GEO_URL = 'https://geocoding-api.open-meteo.com/v1/search'
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast'
const REVERSE_URL = 'https://api.bigdatacloud.net/data/reverse-geocode-client'

export async function searchCities(query) {
  if (!query.trim()) return []
  const url = `${GEO_URL}?name=${encodeURIComponent(query)}&count=8&language=en&format=json`
  const res = await fetch(url)
  if (!res.ok) throw new Error('City search failed')
  const data = await res.json()
  return (data.results || []).map(r => ({
    id: r.id,
    name: r.name,
    country: r.country,
    countryCode: r.country_code,
    admin1: r.admin1,
    lat: r.latitude,
    lon: r.longitude,
    timezone: r.timezone
  }))
}

export async function fetchWeather(lat, lon, timezone) {
  const params = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    current: 'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m,wind_direction_10m,pressure_msl,cloud_cover,wind_gusts_10m',
    hourly: 'temperature_2m,weather_code,precipitation_probability,uv_index,is_day',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max,uv_index_max,wind_speed_10m_max',
    timezone: timezone || 'auto',
    forecast_days: '7',
    temperature_unit: 'celsius',
    wind_speed_unit: 'kmh'
  })
  const res = await fetch(`${FORECAST_URL}?${params}`)
  if (!res.ok) throw new Error('Weather request failed')
  return res.json()
}

export async function reverseGeocode(lat, lon) {
  try {
    const res = await fetch(`${REVERSE_URL}?latitude=${lat}&longitude=${lon}&localityLanguage=en`)
    if (!res.ok) throw new Error()
    const data = await res.json()
    return {
      name: data.city || data.locality || data.principalSubdivision || 'My location',
      country: data.countryName || '',
      countryCode: data.countryCode || '',
      admin1: data.principalSubdivision || ''
    }
  } catch {
    return { name: 'My location', country: '', countryCode: '', admin1: '' }
  }
}

export const DEFAULT_CITY = {
  id: 112931,
  name: 'Tehran',
  country: 'Iran',
  countryCode: 'IR',
  admin1: 'Tehran',
  lat: 35.69439,
  lon: 51.42151,
  timezone: 'Asia/Tehran'
}
