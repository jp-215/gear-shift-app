/** @import { ReactNode } from 'react' */

const CLAY = '#d97757'
const INK = '#141413'

/**
 * @param {number} x
 * @param {number} y
 * @param {number} width
 * @param {number} height
 * @param {string} fill
 * @param {number} [rx]
 */
const box = (x, y, width, height, fill, rx) => (
  <rect key={`${x} ${y} ${width}`} x={x} y={y} width={width} height={height} rx={rx} fill={fill} />
)

const body = [
  box(6, 8, 18, 12, CLAY),
  box(4, 13, 2, 4, CLAY),
  box(24, 13, 2, 4, CLAY),
  ...[7, 10, 18, 21].map(x => box(x, 20, 2, 4, CLAY)),
]
const leftEye = box(10, 11, 2, 3, INK)
const rightEye = box(18, 11, 2, 3, INK)

/** @type {Record<string, ReactNode>} */
const DRESSED = {
  // An architect: black turtleneck, round glasses, pencil and blueprint.
  planner: (
    <>
      {box(6, 17.4, 18, 2.6, '#26262a')}
      {leftEye}
      {rightEye}
      <g fill="#fff" fillOpacity="0.18" stroke={INK} strokeWidth="0.7">
        <circle cx="11" cy="12.5" r="2.9" />
        <circle cx="19" cy="12.5" r="2.9" />
      </g>
      <path d="M13.9 12.2Q15 11.4 16.1 12.2" fill="none" stroke={INK} strokeWidth="0.7" />
      <g transform="rotate(-24 23 7)">
        {box(19, 6.4, 7, 1.3, '#f2b705')}
        <path d="M26 6.4L28 7.05L26 7.7Z" fill="#e8c39e" />
        {box(18, 6.4, 1.2, 1.3, '#c4506a')}
      </g>
      <g transform="rotate(-42 27 16)">
        {box(21.5, 14.2, 12, 3.8, '#2f6db5', 1.9)}
        {box(23.5, 14.2, 0.5, 3.8, '#fff')}
        {box(31, 14.2, 0.5, 3.8, '#fff')}
        {box(25, 15.8, 5, 0.4, '#fff')}
      </g>
    </>
  ),
  // Hard hat and hammer.
  builder: (
    <>
      {leftEye}
      {rightEye}
      <path d="M7.5 8C7.5-0.2 22.5-0.2 22.5 8Z" fill="#f2b705" />
      {box(13.4, 2, 3.2, 5.4, '#ffd24a', 1)}
      {box(4.6, 7, 20.8, 1.9, '#d99e00', 0.9)}
      {box(27, 9, 1.6, 10, '#8a5a36', 0.5)}
      {box(24.6, 7.2, 6.4, 3.2, '#6e747a', 0.6)}
      {box(24, 13.6, 5, 2.8, CLAY)}
    </>
  ),
  // Magnifying glass over one eye.
  reviewer: (
    <>
      {leftEye}
      <line x1="22.6" y1="16" x2="30" y2="22.6" stroke="#8a5a36" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="19" cy="12.5" r="5.2" fill="#d6ecf7" stroke="#3a4046" strokeWidth="1.3" />
      {box(17.4, 10, 3.2, 5, INK)}
      <path d="M15.6 11Q16.4 9 18.4 8.6" fill="none" stroke="#fff" strokeWidth="0.8" strokeLinecap="round" />
      {box(25, 17, 3.4, 3, CLAY)}
    </>
  ),
}

/** The team in the order they work. */
export const TEAM = ['planner', 'builder', 'reviewer']

/**
 * A sub team member as a Claude mascot, dressed for the job. An unknown role goes undressed.
 *
 * @param {{ role: string, width: number }} props
 */
export function Mascot({ role, width }) {
  return (
    <svg
      className="mascot"
      viewBox="0 -1 34 26"
      width={width}
      height={Math.round((width * 26) / 34)}
      aria-hidden="true"
    >
      {body}
      {DRESSED[role] ?? [leftEye, rightEye]}
    </svg>
  )
}
