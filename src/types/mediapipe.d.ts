import type { FaceMesh as FaceMeshType, Results, Options } from '@mediapipe/face_mesh'
import type { Camera as CameraType, CameraOptions } from '@mediapipe/camera_utils'

declare global {
  const FaceMesh: typeof FaceMeshType
  const Camera: typeof CameraType
}

export type { Results, Options, CameraOptions }
