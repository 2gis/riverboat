import { useEffect, type RefObject } from 'react'
import type { Map } from '@2gis/mapgl/types'
import {
  MAP_BACKWARD_STEP_PX,
  MAP_CENTER_BOTTOM_OFFSET_PX,
  MAP_FORWARD_STEP_PX,
  MAP_ROTATION_STEP_DEGREES,
} from '../constants/map'

/**
 * Hook that sets up keyboard controls for the map.
 *
 * W/S — move forward/backward from the current center.
 * A/D — rotate left/right continuously while the key is held.
 */
export function useControls(
  mapRef: RefObject<Map | null>,
  containerRef: RefObject<HTMLDivElement | null>
) {
  useEffect(() => {
    let moveIntervalId: ReturnType<typeof setInterval> | null = null
    let rotateIntervalId: ReturnType<typeof setInterval> | null = null

    const moveForward = () => {
      const map = mapRef.current
      if (!map) return
      const width = containerRef.current?.clientWidth ?? window.innerWidth
      const screenHeight = window.innerHeight
      const centerX = width / 2
      const centerY = screenHeight - MAP_CENTER_BOTTOM_OFFSET_PX
      const targetX = centerX
      const targetY = centerY - MAP_FORWARD_STEP_PX
      const newCenter = map.unproject([targetX, targetY])
      map.setCenter(newCenter, { duration: 0 })
    }

    const moveBackward = () => {
      const map = mapRef.current
      if (!map) return
      const width = containerRef.current?.clientWidth ?? window.innerWidth
      const screenHeight = window.innerHeight
      const centerX = width / 2
      const centerY = screenHeight - MAP_CENTER_BOTTOM_OFFSET_PX
      const targetX = centerX
      const targetY = centerY + MAP_BACKWARD_STEP_PX
      const newCenter = map.unproject([targetX, targetY])
      map.setCenter(newCenter, { duration: 0 })
    }

    const rotateLeft = () => {
      const map = mapRef.current
      if (!map) return
      map.setRotation(map.getRotation() + MAP_ROTATION_STEP_DEGREES, { duration: 0 })
    }

    const rotateRight = () => {
      const map = mapRef.current
      if (!map) return
      map.setRotation(map.getRotation() - MAP_ROTATION_STEP_DEGREES, { duration: 0 })
    }

    const startMovingForward = () => {
      if (moveIntervalId) return
      moveForward()
      moveIntervalId = setInterval(moveForward, 50)
    }

    const startMovingBackward = () => {
      if (moveIntervalId) return
      moveBackward()
      moveIntervalId = setInterval(moveBackward, 50)
    }

    const stopMoving = () => {
      if (moveIntervalId) {
        clearInterval(moveIntervalId)
        moveIntervalId = null
      }
    }

    const startRotatingLeft = () => {
      if (rotateIntervalId) return
      rotateLeft()
      rotateIntervalId = setInterval(rotateLeft, 50)
    }

    const startRotatingRight = () => {
      if (rotateIntervalId) return
      rotateRight()
      rotateIntervalId = setInterval(rotateRight, 50)
    }

    const stopRotating = () => {
      if (rotateIntervalId) {
        clearInterval(rotateIntervalId)
        rotateIntervalId = null
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return
      const key = event.key.toLowerCase()
      if (key === 'w') {
        startMovingForward()
      } else if (key === 's') {
        startMovingBackward()
      } else if (key === 'a') {
        startRotatingLeft()
      } else if (key === 'd') {
        startRotatingRight()
      }
    }

    const handleKeyUp = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase()
      if (key === 'w' || key === 's') {
        stopMoving()
      } else if (key === 'a' || key === 'd') {
        stopRotating()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)

    return () => {
      stopMoving()
      stopRotating()
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [mapRef, containerRef])
}
