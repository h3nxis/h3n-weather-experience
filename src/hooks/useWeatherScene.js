import { useEffect, useRef } from 'react'
import { WeatherScene } from '../three/WeatherScene.js'

/**
 * Owns the WeatherScene lifecycle. The scene persists across
 * boot → entrance → live; only one instance is ever created.
 * Returns a ref to attach to the canvas container.
 */
export function useWeatherScene(onReady) {
  const containerRef = useRef(null)
  const sceneRef = useRef(null)
  const readyRef = useRef(onReady)
  readyRef.current = onReady

  useEffect(() => {
    if (!containerRef.current || sceneRef.current) return
    const scene = new WeatherScene(containerRef.current)
    sceneRef.current = scene
    if (readyRef.current) readyRef.current(scene)
    return () => {
      scene.dispose()
      sceneRef.current = null
    }
  }, [])

  return { containerRef, sceneRef }
}
