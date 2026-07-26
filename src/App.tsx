import { useCallback, useEffect, useRef, useState } from 'react'
import { useEyeTracker, type GazePoint } from './hooks/useEyeTracker'
import { Cursor } from './components/Cursor'
import { Map2GIS } from './components/Map2GIS'
import { SettingsModal } from './components/SettingsModal'
import { type GazeSettings, DEFAULT_GAZE_SETTINGS } from './types/gaze'
import { type MapSettings, DEFAULT_MAP_SETTINGS, normalizeMapSettings, isMapSettings } from './types/mapSettings'
import './App.css'

const GAZE_THRESHOLD_PX = 80
const GAZE_CENTERING_DELAY_MS = 1500
const GAZE_SETTINGS_STORAGE_KEY = 'gaze-settings'

function loadGazeSettings(): GazeSettings {
  try {
    const raw = localStorage.getItem(GAZE_SETTINGS_STORAGE_KEY)
    if (!raw) return DEFAULT_GAZE_SETTINGS

    const parsed = JSON.parse(raw) as unknown
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      !('deadZonePx' in parsed) ||
      !('zones' in parsed)
    ) {
      return DEFAULT_GAZE_SETTINGS
    }

    const candidate = parsed as { deadZonePx: unknown; zones: unknown }
    const deadZonePx =
      typeof candidate.deadZonePx === 'number' ? candidate.deadZonePx : DEFAULT_GAZE_SETTINGS.deadZonePx

    const zones = Array.isArray(candidate.zones)
      ? candidate.zones
          .filter(
            (zone): zone is { radius: number; forwardMultiplier: number; backwardMultiplier: number } =>
              typeof zone === 'object' &&
              zone !== null &&
              'radius' in zone &&
              typeof zone.radius === 'number' &&
              'forwardMultiplier' in zone &&
              typeof zone.forwardMultiplier === 'number' &&
              'backwardMultiplier' in zone &&
              typeof zone.backwardMultiplier === 'number'
          )
          .map((zone) => ({
            radius: Math.max(0, zone.radius),
            forwardMultiplier: Math.max(0, zone.forwardMultiplier),
            backwardMultiplier: Math.max(0, zone.backwardMultiplier),
          }))
      : DEFAULT_GAZE_SETTINGS.zones

    return { deadZonePx: Math.max(0, deadZonePx), zones }
  } catch {
    return DEFAULT_GAZE_SETTINGS
  }
}

function saveGazeSettings(settings: GazeSettings): void {
  try {
    localStorage.setItem(GAZE_SETTINGS_STORAGE_KEY, JSON.stringify(settings))
  } catch {
    // Ignore storage errors (e.g. private mode).
  }
}

const MAP_SETTINGS_STORAGE_KEY = 'map-settings'

function loadMapSettings(): MapSettings {
  try {
    const raw = localStorage.getItem(MAP_SETTINGS_STORAGE_KEY)
    if (!raw) return DEFAULT_MAP_SETTINGS

    const parsed = JSON.parse(raw) as unknown
    if (!isMapSettings(parsed)) return DEFAULT_MAP_SETTINGS

    return normalizeMapSettings(parsed)
  } catch {
    return DEFAULT_MAP_SETTINGS
  }
}

function saveMapSettings(settings: MapSettings): void {
  try {
    localStorage.setItem(MAP_SETTINGS_STORAGE_KEY, JSON.stringify(settings))
  } catch {
    // Ignore storage errors (e.g. private mode).
  }
}

function App() {
  const [videoElement, setVideoElement] = useState<HTMLVideoElement | null>(null)
  const [started, setStarted] = useState(false)
  const [cursor, setCursor] = useState({
    x: window.innerWidth / 2,
    y: window.innerHeight / 2,
  })

  const cursorRef = useRef({
    x: window.innerWidth / 2,
    y: window.innerHeight / 2,
  })
  const idlePositionRef = useRef({
    x: window.innerWidth / 2,
    y: window.innerHeight / 2,
  })

  const handleGaze = useCallback((point: GazePoint) => {
    const width = window.innerWidth
    const height = window.innerHeight

    // Map normalized gaze coordinates to screen pixels.
    // x is flipped because the webcam preview is mirrored.
    const x = (1 - point.x) * width
    const y = point.y * height

    const position = { x, y }
    cursorRef.current = position
    setCursor(position)

    if (isCalibratingRef.current) {
      gazeSamplesRef.current.push({ x, y })
    }
  }, [])

  const { isReady, error } = useEyeTracker({
    video: videoElement,
    onGaze: handleGaze,
    enabled: started,
  })

  const [gazeControlsReady, setGazeControlsReady] = useState(false)
  const [gazeSettings, setGazeSettings] = useState<GazeSettings>(loadGazeSettings)
  const [mapSettings, setMapSettings] = useState<MapSettings>(loadMapSettings)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const activeSimulatedKeysRef = useRef<Set<string>>(new Set())
  const isCalibratingRef = useRef(false)
  const gazeSamplesRef = useRef<{ x: number; y: number }[]>([])

  // Persist gaze movement settings across sessions.
  useEffect(() => {
    saveGazeSettings(gazeSettings)
  }, [gazeSettings])

  // Persist map settings across sessions.
  useEffect(() => {
    saveMapSettings(mapSettings)
  }, [mapSettings])

  // When eye tracking becomes ready, collect gaze samples for a short delay and then
  // lock the idle position to the average gaze position. This compensates for any
  // systematic offset in the tracker (e.g. the cursor tending to sit above centre).
  useEffect(() => {
    if (!isReady) {
      setGazeControlsReady(false)
      isCalibratingRef.current = false
      gazeSamplesRef.current = []
      return
    }

    isCalibratingRef.current = true
    gazeSamplesRef.current = []

    const timeoutId = setTimeout(() => {
      isCalibratingRef.current = false

      const samples = gazeSamplesRef.current
      const avgX =
        samples.length > 0
          ? samples.reduce((sum, sample) => sum + sample.x, 0) / samples.length
          : window.innerWidth / 2
      const avgY =
        samples.length > 0
          ? samples.reduce((sum, sample) => sum + sample.y, 0) / samples.length
          : window.innerHeight / 2

      const idlePosition = { x: avgX, y: avgY }
      idlePositionRef.current = idlePosition
      setCursor(idlePosition)
      setGazeControlsReady(true)
    }, GAZE_CENTERING_DELAY_MS)

    return () => clearTimeout(timeoutId)
  }, [isReady])

  // Simulate key presses for rotation based on how far the cursor has moved left/right
  // from the idle position. Forward/backward movement is handled by useGazeMovement
  // with variable speed zones.
  useEffect(() => {
    if (!gazeControlsReady) {
      const activeKeys = activeSimulatedKeysRef.current
      activeKeys.forEach((key) => {
        window.dispatchEvent(new KeyboardEvent('keyup', { key }))
      })
      activeKeys.clear()
      return
    }

    const idle = idlePositionRef.current
    const dx = cursor.x - idle.x

    const desiredKeys = new Set<string>()
    if (dx < -GAZE_THRESHOLD_PX) desiredKeys.add('a')
    if (dx > GAZE_THRESHOLD_PX) desiredKeys.add('d')

    const activeKeys = activeSimulatedKeysRef.current

    desiredKeys.forEach((key) => {
      if (!activeKeys.has(key)) {
        window.dispatchEvent(new KeyboardEvent('keydown', { key, repeat: false }))
        activeKeys.add(key)
      }
    })

    activeKeys.forEach((key) => {
      if (!desiredKeys.has(key)) {
        window.dispatchEvent(new KeyboardEvent('keyup', { key }))
        activeKeys.delete(key)
      }
    })
  }, [cursor, gazeControlsReady])

  // Release all simulated keys when the component unmounts.
  useEffect(() => {
    const activeKeys = activeSimulatedKeysRef.current
    return () => {
      activeKeys.forEach((key) => {
        window.dispatchEvent(new KeyboardEvent('keyup', { key }))
      })
      activeKeys.clear()
    }
  }, [])

  return (
    <div className="app">
      <Map2GIS
        cursorRef={cursorRef}
        idlePositionRef={idlePositionRef}
        gazeEnabled={gazeControlsReady}
        gazeSettings={gazeSettings}
        mapSettings={mapSettings}
      />

      <video
        ref={setVideoElement}
        className="video-preview"
        playsInline
        muted
        autoPlay
      />

      <Cursor x={cursor.x} y={cursor.y} />

      <button
        type="button"
        className="settings-button"
        onClick={() => setIsSettingsOpen(true)}
        aria-label="Открыть настройки"
      >
        ⚙
      </button>

      {isSettingsOpen && (
        <SettingsModal
          gazeSettings={gazeSettings}
          mapSettings={mapSettings}
          onSaveGaze={(next) => setGazeSettings(next)}
          onSaveMap={(next) => setMapSettings(next)}
          onClose={() => setIsSettingsOpen(false)}
        />
      )}

      {!started && (
        <button
          type="button"
          className="start-button"
          onClick={() => setStarted(true)}
        >
          Start eye tracking
        </button>
      )}

      {started && !isReady && !error && (
        <div className="message">Initializing camera and models...</div>
      )}

      {error && <div className="message error">{error}</div>}
    </div>
  )
}

export default App
