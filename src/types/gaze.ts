export interface GazeZone {
  /** Outer boundary of this zone in pixels from the idle position. */
  radius: number
  /** Multiplier applied to the base forward speed inside this zone. */
  forwardMultiplier: number
  /** Multiplier applied to the base backward speed inside this zone. */
  backwardMultiplier: number
}

export interface GazeSettings {
  /** Radius around the idle position where no movement happens. */
  deadZonePx: number
  /** Ordered list of zones beyond the dead zone. */
  zones: GazeZone[]
}

export const DEFAULT_GAZE_SETTINGS: GazeSettings = {
  deadZonePx: 80,
  zones: [
    { radius: 150, forwardMultiplier: 1, backwardMultiplier: 1 },
    { radius: 220, forwardMultiplier: 2, backwardMultiplier: 2 },
    { radius: 300, forwardMultiplier: 3, backwardMultiplier: 3 },
  ],
}

/**
 * Returns the multipliers for a given gaze distance.
 */
export function getGazeMultipliers(
  settings: GazeSettings,
  distance: number
): { forwardMultiplier: number; backwardMultiplier: number } {
  if (distance <= settings.deadZonePx) {
    return { forwardMultiplier: 0, backwardMultiplier: 0 }
  }

  const sortedZones = [...settings.zones].sort((a, b) => a.radius - b.radius)
  let result = { forwardMultiplier: 0, backwardMultiplier: 0 }

  for (let i = 0; i < sortedZones.length; i++) {
    const prevRadius = i === 0 ? settings.deadZonePx : sortedZones[i - 1].radius
    const zone = sortedZones[i]
    if (distance > prevRadius) {
      result = {
        forwardMultiplier: zone.forwardMultiplier,
        backwardMultiplier: zone.backwardMultiplier,
      }
    }
  }

  return result
}
