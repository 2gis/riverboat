/**
 * Vertical offset of the map rotation center from the bottom edge of the viewport in pixels.
 * The map center is shifted to the bottom so rotation happens around the bottom-center point
 * instead of the geometric center of the screen.
 */
export const MAP_CENTER_BOTTOM_OFFSET_PX = 15

/**
 * Screen distance in pixels to look ahead of the map center when moving forward.
 */
export const MAP_FORWARD_STEP_PX = 5

/**
 * Screen distance in pixels to look behind the map center when moving backward.
 */
export const MAP_BACKWARD_STEP_PX = 3

/**
 * Rotation step in degrees applied on each A/D key press.
 */
export const MAP_ROTATION_STEP_DEGREES = 0.5

/**
 * Gaze dead zone around the calibrated idle position. No movement happens while the
 * cursor stays within this distance from the center.
 */
export const GAZE_MOVE_DEAD_ZONE_PX = 80

/**
 * Width of each additional speed zone beyond the dead zone for gaze-based movement.
 */
export const GAZE_MOVE_ZONE_SIZE_PX = 70

/**
 * Maximum zone index (0-based) for gaze-based movement. Together with the dead zone
 * this defines how many speed steps exist.
 */
export const GAZE_MOVE_MAX_ZONE = 2

/**
 * Base forward speed in pixels per tick for the first gaze movement zone.
 * Speed is multiplied by the zone index + 1 in deeper zones.
 */
export const MAP_FORWARD_SPEED_BASE_PX = 3

/**
 * Base backward speed in pixels per tick for the first gaze movement zone.
 * Speed is multiplied by the zone index + 1 in deeper zones.
 */
export const MAP_BACKWARD_SPEED_BASE_PX = 2
