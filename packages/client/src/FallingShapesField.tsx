import type { CSSProperties } from 'react'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import styles from './FallingShapesField.module.css'
import {
  buildStaticField,
  type FallingDirection,
  fallingDirection,
  fallingGrid,
} from './falling-shapes.ts'
import {
  advanceFallingSimulation,
  createFallingSimulation,
  visibleFallingShapes,
} from './falling-simulation.ts'
import { useReducedMotion } from './motion-preference.ts'

const TICK_MS = 50
type Geometry = { columns: number; rows: number; direction: FallingDirection }

export function FallingShapesField({
  progress,
  estimatedDurationMs,
  overdue,
  seed,
}: {
  progress: number
  estimatedDurationMs?: number
  overdue: boolean
  seed?: number
}) {
  const rootRef = useRef<HTMLDivElement>(null)
  const [geometry, setGeometry] = useState<Geometry>({
    ...fallingGrid('vertical'),
    direction: 'vertical',
  })
  const reducedMotion = useReducedMotion()
  const [view, setView] = useState(createFallingSimulation)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    let direction: FallingDirection | undefined
    const update = () => {
      const rect = root.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) return
      if (!direction) direction = fallingDirection(rect.width, rect.height)
      setGeometry({ ...fallingGrid(direction, rect.width, rect.height), direction })
    }
    update()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(update)
    observer.observe(root)
    return () => observer.disconnect()
  }, [])

  const readInputs = useEffectEvent(() => ({
    progress,
    seed: seed ?? 0,
    estimatedDurationMs,
    overdue,
  }))
  useEffect(() => {
    let simulation = createFallingSimulation()
    if (reducedMotion) {
      const { seed, progress } = readInputs()
      const settled = buildStaticField(
        geometry.direction,
        geometry.columns,
        geometry.rows,
        seed,
        Math.max(1, Math.floor(progress * 6)),
      )
      setView({ ...simulation, settled })
      return
    }
    setView(simulation)
    const startedAt = Date.now()
    const timer = window.setInterval(() => {
      simulation = advanceFallingSimulation(simulation, {
        elapsed: Date.now() - startedAt,
        ...geometry,
        ...readInputs(),
      })
      setView(simulation)
    }, TICK_MS)
    return () => window.clearInterval(timer)
  }, [geometry, reducedMotion])
  const pieces = visibleFallingShapes(view)
  return (
    <div
      ref={rootRef}
      className={styles.field}
      data-running-part="falling-shapes-field"
      data-overdue={overdue || undefined}
      data-direction={geometry.direction}
      data-recycling={view.recycling || undefined}
      style={
        { '--shape-columns': geometry.columns, '--shape-rows': geometry.rows } as CSSProperties
      }
    >
      <div className={styles.grid}>
        {view.clearingCells.map((cell) => (
          <span
            key={`${cell.x}-${cell.y}`}
            className={styles.clearingCell}
            style={{ '--clear-x': cell.x, '--clear-y': cell.y } as CSSProperties}
          />
        ))}
        {pieces.map((piece) => (
          <div
            key={piece.id}
            className={styles.piece}
            data-piece={piece.id}
            data-piece-phase={piece.phase}
            style={
              {
                '--piece-x': piece.x,
                '--piece-y': piece.y,
                '--piece-width': Math.max(...piece.cells.map((cell) => cell.x)) + 1,
                '--piece-height': Math.max(...piece.cells.map((cell) => cell.y)) + 1,
              } as CSSProperties
            }
          >
            {piece.cells.map((cell) => (
              <span
                key={`${cell.x}-${cell.y}`}
                className={styles.cell}
                style={{ '--cell-x': cell.x, '--cell-y': cell.y } as CSSProperties}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
