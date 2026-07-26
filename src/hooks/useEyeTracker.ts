import { useEffect, useRef, useState } from 'react'
import type { Results } from '@mediapipe/face_mesh'

export interface GazePoint {
  x: number
  y: number
}

export interface UseEyeTrackerOptions {
  video: HTMLVideoElement | null
  onGaze: (point: GazePoint) => void
  enabled?: boolean
}

export function useEyeTracker({ video, onGaze, enabled = true }: UseEyeTrackerOptions) {
  const [isReady, setIsReady] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const onGazeRef = useRef(onGaze)
  onGazeRef.current = onGaze

  useEffect(() => {
    if (!video || !enabled) {
      setIsReady(false)
      return
    }

    const faceMesh = new FaceMesh({
      locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`,
    })

    faceMesh.setOptions({
      maxNumFaces: 1,
      refineLandmarks: true,
      minDetectionConfidence: 0.5,
      minTrackingConfidence: 0.5,
    })

    faceMesh.onResults((results: Results) => {
      if (!results.multiFaceLandmarks?.length) return

      const landmarks = results.multiFaceLandmarks[0]
      const leftIris = landmarks[468]
      const rightIris = landmarks[473]

      if (leftIris && rightIris) {
        const x = (leftIris.x + rightIris.x) / 2
        const y = (leftIris.y + rightIris.y) / 2
        onGazeRef.current({ x, y })
      }
    })

    const camera = new Camera(video, {
      onFrame: async () => {
        await faceMesh.send({ image: video })
      },
      width: 640,
      height: 480,
    })

    camera
      .start()
      .then(() => {
        setIsReady(true)
        setError(null)
      })
      .catch((err: unknown) => {
        const message = err instanceof Error ? err.message : 'Failed to access webcam'
        setError(message)
        setIsReady(false)
      })

    return () => {
      camera.stop()
      faceMesh.close()
    }
  }, [video, enabled])

  return { isReady, error }
}
