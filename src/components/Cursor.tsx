import { useEffect, useState } from 'react'

interface CursorProps {
  x: number
  y: number
}

export function Cursor({ x, y }: CursorProps) {
  const [position, setPosition] = useState({ x, y })

  useEffect(() => {
    let animationId: number
    const smoothing = 0.12

    const animate = () => {
      setPosition((prev) => ({
        x: prev.x + (x - prev.x) * smoothing,
        y: prev.y + (y - prev.y) * smoothing,
      }))
      animationId = requestAnimationFrame(animate)
    }

    animationId = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(animationId)
  }, [x, y])

  return (
    <div
      className="eye-cursor"
      style={{
        transform: `translate(${position.x}px, ${position.y}px)`,
      }}
    />
  )
}
