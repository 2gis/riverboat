import { useEffect, useRef, useState, type RefObject } from 'react'
import { load } from '@2gis/mapgl'
import type { Map } from '@2gis/mapgl/types'
import { useControls } from '../hooks/useControls'
import { useGazeMovement } from '../hooks/useGazeMovement'
import { MAP_CENTER_BOTTOM_OFFSET_PX } from '../constants/map'
import type { GazeSettings } from '../types/gaze'
import type { MapSettings } from '../types/mapSettings'

declare global {
  interface Window {
    map?: Map
  }
}

// Replace with your 2GIS MapGL API key from https://dev.2gis.com/
const API_KEY = 'a1893935-6834-4445-b97a-3405fb426c5b'
// const API_KEY = '4970330e-7f1c-4921-808c-0eb7c4e6'

interface Map2GISProps {
  cursorRef?: RefObject<{ x: number; y: number }>
  idlePositionRef?: RefObject<{ x: number; y: number }>
  gazeEnabled?: boolean
  gazeSettings: GazeSettings
  mapSettings: MapSettings
}

export function Map2GIS({ cursorRef, idlePositionRef, gazeEnabled, gazeSettings, mapSettings }: Map2GISProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<Map | null>(null)
  const [error, setError] = useState<string | null>(null)

  useControls(mapRef, containerRef)
  useGazeMovement(mapRef, containerRef, cursorRef, idlePositionRef, gazeEnabled ?? false, gazeSettings)

  useEffect(() => {
    if (!containerRef.current) return

    let cancelled = false

    const setBottomPadding = () => {
      const map = mapRef.current
      const screenHeight = window.innerHeight
      const containerHeight = containerRef.current?.clientHeight ?? screenHeight * 1.5
      if (!map) return
      map.setPadding(
        {
          top: Math.max(0, screenHeight - MAP_CENTER_BOTTOM_OFFSET_PX * 2),
          bottom: Math.max(0, containerHeight - screenHeight),
          left: 0,
          right: 0,
        },
        { duration: 0 }
      )
    }

    const handleResize = () => {
      setBottomPadding()
      mapRef.current?.invalidateSize()
    }

    window.addEventListener('resize', handleResize)

    load()
      .then((mapglAPI) => {
        if (cancelled || !containerRef.current) return

        const map = new mapglAPI.Map(containerRef.current, {
          center: [30.295709581171934, 60.07504518434822],
          zoom: 21,
          key: API_KEY,
          style: 'eb10e2c3-3c28-4b81-b74b-859c9c4cf47e',
          maxPitch: mapSettings.maxPitch,
          minPitch: mapSettings.minPitch,
          maxZoom: mapSettings.maxZoom,
          minZoom: mapSettings.minZoom,
          rotation: -76.34019,
          pitch: 75,
          zoomControl: false,
          styleState: {
            "immersiveRoadsOn": true
          }
        })

        mapRef.current = map
        window.map = map

        // Shift the map center to the bottom of the viewport so rotation happens
        // around the bottom-center point instead of the geometric center.
        setBottomPadding()
      })
      .catch((err: unknown) => {
        if (cancelled) return
        const message = err instanceof Error ? err.message : 'Failed to load 2GIS MapGL'
        setError(message)
      })

    return () => {
      cancelled = true
      window.removeEventListener('resize', handleResize)
      mapRef.current?.destroy()
      mapRef.current = null
      window.map = undefined
    }
  }, [mapSettings])

  if (error) {
    return (
      <div className="map-error">
        <p>Map error: {error}</p>
        <p>Check your API key.</p>
      </div>
    )
  }

  return <div ref={containerRef} className="map-container" />
}
