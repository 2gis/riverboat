import { useEffect, type RefObject } from 'react'
import type { Map } from '@2gis/mapgl/types'
import {
  MAP_BACKWARD_SPEED_BASE_PX,
  MAP_CENTER_BOTTOM_OFFSET_PX,
  MAP_FORWARD_SPEED_BASE_PX,
} from '../constants/map'
import { type GazeSettings, getGazeMultipliers } from '../types/gaze'

export interface GazeMovementPoint {
  x: number
  y: number
}

/**
 * Hook that continuously moves the map forward/backward based on how far the gaze
 * cursor is from the calibrated idle position.
 *
 * - Up to the dead zone: no movement.
 * - Beyond the dead zone the gaze offset is divided into zones. Each deeper zone
 *   multiplies the base speed, so the further the look from the center, the faster
 *   the map moves.
 */
export function useGazeMovement(
  mapRef: RefObject<Map | null>,
  containerRef: RefObject<HTMLDivElement | null>,
  cursorRef: RefObject<GazeMovementPoint> | undefined,
  idlePositionRef: RefObject<GazeMovementPoint> | undefined,
  enabled: boolean,
  settings: GazeSettings
) {
  useEffect(() => {
    if (!enabled || !cursorRef?.current || !idlePositionRef?.current) return

    let intervalId: ReturnType<typeof setInterval> | null = null

    const move = () => {
      const map = mapRef.current
      if (!map) return

      const cursor = cursorRef.current
      const idle = idlePositionRef.current
      if (!cursor || !idle) return

      const dy = cursor.y - idle.y
      const distance = Math.abs(dy)

      const { forwardMultiplier, backwardMultiplier } = getGazeMultipliers(settings, distance)
      if (forwardMultiplier === 0 && backwardMultiplier === 0) return

      const width = containerRef.current?.clientWidth ?? window.innerWidth
      const screenHeight = window.innerHeight
      const centerX = width / 2
      const centerY = screenHeight - MAP_CENTER_BOTTOM_OFFSET_PX

      if (dy < 0) {
        const step = MAP_FORWARD_SPEED_BASE_PX * forwardMultiplier
        const targetY = centerY - step
        const newCenter = map.unproject([centerX, targetY])
        map.setCenter(newCenter, { duration: 0 })
      } else {
        const step = MAP_BACKWARD_SPEED_BASE_PX * backwardMultiplier
        const targetY = centerY + step
        const newCenter = map.unproject([centerX, targetY])
        map.setCenter(newCenter, { duration: 0 })
      }
    }

    intervalId = setInterval(move, 50)

    return () => {
      if (intervalId) {
        clearInterval(intervalId)
        intervalId = null
      }
    }
  }, [mapRef, containerRef, cursorRef, idlePositionRef, enabled, settings])
}
