import type { ReactElement } from 'react'

const W = 520
const H = 340
const X_MIN = -6
const X_MAX = 6
const Y_MIN = -4
const Y_MAX = 10
const LEFT = 30
const RIGHT = 490
const TOP = 30
const BOTTOM = 340

const sx = (x: number) => LEFT + ((x - X_MIN) / (X_MAX - X_MIN)) * (RIGHT - LEFT)
const sy = (y: number) => BOTTOM - ((y - Y_MIN) / (Y_MAX - Y_MIN)) * (BOTTOM - TOP)

function GraphLine() {
  const xs = Array.from({ length: X_MAX - X_MIN + 1 }, (_, index) => X_MIN + index)
  const ys = Array.from({ length: Y_MAX - Y_MIN + 1 }, (_, index) => Y_MIN + index)
  const xLabels = [-4, -2, 2, 4]
  const yLabels = [2, 4, 6, 8, 10]
  const lineA = { x: -2.5, y: -4 }
  const lineB = { x: 4.5, y: 10 }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="График линейной функции, проходящий через точки (0; 1) и (2; 5)">
      <rect x={LEFT} y={TOP} width={RIGHT - LEFT} height={BOTTOM - TOP} fill="var(--pan)" stroke="var(--ln)" />
      {xs.map((x) => (
        <line key={`x-${x}`} x1={sx(x)} y1={TOP} x2={sx(x)} y2={BOTTOM} stroke="currentColor" strokeWidth="1" opacity={x === 0 ? 0 : 0.09} />
      ))}
      {ys.map((y) => (
        <line key={`y-${y}`} x1={LEFT} y1={sy(y)} x2={RIGHT} y2={sy(y)} stroke="currentColor" strokeWidth="1" opacity={y === 0 ? 0 : 0.09} />
      ))}
      <line x1={LEFT} y1={sy(0)} x2={RIGHT} y2={sy(0)} stroke="currentColor" strokeWidth="1.8" />
      <line x1={sx(0)} y1={TOP} x2={sx(0)} y2={BOTTOM} stroke="currentColor" strokeWidth="1.8" />
      <path d={`M${RIGHT - 9} ${sy(0) - 5}L${RIGHT} ${sy(0)}L${RIGHT - 9} ${sy(0) + 5}`} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d={`M${sx(0) - 5} ${TOP + 9}L${sx(0)} ${TOP}L${sx(0) + 5} ${TOP + 9}`} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      {xs
        .filter((x) => x !== 0)
        .map((x) => (
          <line key={`tx-${x}`} x1={sx(x)} y1={sy(0) - 4} x2={sx(x)} y2={sy(0) + 4} stroke="currentColor" strokeWidth="1.4" />
        ))}
      {ys
        .filter((y) => y !== 0)
        .map((y) => (
          <line key={`ty-${y}`} x1={sx(0) - 4} y1={sy(y)} x2={sx(0) + 4} y2={sy(y)} stroke="currentColor" strokeWidth="1.4" />
        ))}
      {xLabels.map((x) => (
        <text key={`lx-${x}`} x={sx(x)} y={sy(0) + 21} textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--mut)">
          {x}
        </text>
      ))}
      {yLabels.map((y) => (
        <text key={`ly-${y}`} x={sx(0) - 10} y={sy(y) + 4} textAnchor="end" fontSize="12" fontWeight="600" fill="var(--mut)">
          {y}
        </text>
      ))}
      <text x={RIGHT - 6} y={sy(0) - 11} textAnchor="end" fontSize="13" fontWeight="700" fill="var(--mut)">
        x
      </text>
      <text x={sx(0) + 10} y={TOP + 12} fontSize="13" fontWeight="700" fill="var(--mut)">
        y
      </text>
      <text x={sx(0) - 10} y={sy(0) + 21} textAnchor="end" fontSize="12" fontWeight="600" fill="var(--mut)">
        0
      </text>
      <line x1={sx(lineA.x)} y1={sy(lineA.y)} x2={sx(lineB.x)} y2={sy(lineB.y)} stroke="var(--acc)" strokeWidth="3.5" strokeLinecap="round" />
      <line x1={sx(2)} y1={sy(5)} x2={sx(2)} y2={sy(0)} stroke="var(--acc)" strokeWidth="1.4" strokeDasharray="4 4" opacity="0.7" />
      <line x1={sx(0)} y1={sy(5)} x2={sx(2)} y2={sy(5)} stroke="var(--acc)" strokeWidth="1.4" strokeDasharray="4 4" opacity="0.7" />
      <circle cx={sx(0)} cy={sy(1)} r="5" fill="var(--acc)" stroke="var(--pan)" strokeWidth="2.5" />
      <circle cx={sx(2)} cy={sy(5)} r="5" fill="var(--acc)" stroke="var(--pan)" strokeWidth="2.5" />
      <text x={sx(2) + 10} y={sy(5) - 9} fontSize="12.5" fontWeight="700" fill="var(--acc)">
        (2; 5)
      </text>
      <text x={sx(0) - 10} y={sy(1) + 19} textAnchor="end" fontSize="12.5" fontWeight="700" fill="var(--acc)">
        (0; 1)
      </text>
    </svg>
  )
}

const figures: Record<string, () => ReactElement> = {
  'math-graph-line': GraphLine,
}

export function TaskFigure({ id }: { id: string }) {
  const render = figures[id]
  if (!render) return null
  return <figure className="task-figure">{render()}</figure>
}
