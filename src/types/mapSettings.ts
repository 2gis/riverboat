export interface MapSettings {
  /** Maximum allowed zoom level for the map. */
  maxZoom: number
  /** Minimum allowed zoom level for the map. */
  minZoom: number
  /** Maximum allowed pitch angle in degrees. */
  maxPitch: number
  /** Minimum allowed pitch angle in degrees. */
  minPitch: number
}

export const DEFAULT_MAP_SETTINGS: MapSettings = {
  maxZoom: 21,
  minZoom: 21,
  maxPitch: 75,
  minPitch: 75,
}

export function isMapSettings(value: unknown): value is MapSettings {
  return (
    typeof value === 'object' &&
    value !== null &&
    'maxZoom' in value &&
    typeof (value as Record<string, unknown>).maxZoom === 'number' &&
    'minZoom' in value &&
    typeof (value as Record<string, unknown>).minZoom === 'number' &&
    'maxPitch' in value &&
    typeof (value as Record<string, unknown>).maxPitch === 'number' &&
    'minPitch' in value &&
    typeof (value as Record<string, unknown>).minPitch === 'number'
  )
}

export function normalizeMapSettings(settings: MapSettings): MapSettings {
  return {
    maxZoom: Math.max(1, settings.maxZoom),
    minZoom: Math.max(1, settings.minZoom),
    maxPitch: Math.max(0, Math.min(90, settings.maxPitch)),
    minPitch: Math.max(0, Math.min(90, settings.minPitch)),
  }
}
