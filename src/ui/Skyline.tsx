// A small architectural illustration built from repeating office floors.
const towers = [
  [12, 125, 50, 1], [83, 97, 52, 0], [132, 121, 57, 1], [211, 72, 50, 1],
  [317, 94, 64, 0], [393, 64, 49, 0], [458, 108, 62, 1], [551, 123, 44, 0],
  [160, 84, 50, 0], [287, 31, 56, 1], [375, 109, 56, 1], [492, 136, 40, 0],
  [86, 144, 70, 0], [219, 115, 74, 0], [328, 147, 62, 0], [435, 128, 51, 1],
]
export function Skyline() {
  return <svg className="sky" viewBox="0 0 600 196" preserveAspectRatio="xMaxYMax meet" fill="none" aria-hidden="true">
    <g stroke="currentColor" strokeWidth="1" strokeLinejoin="round">
      <path d="M0 195.5H600" />
      {towers.map(([x, y, width, vertical]) => {
        const height = 205 - y
        const side = Math.round(width * 0.5)
        return <g key={x} opacity={y < 100 ? 0.5 : 0.85} transform={`translate(${x} ${y})`}>
          <path fill="var(--sky-front)" d={`M0 0l${width} -12 0 ${height + 12}H0Z`} />
          <path fill="var(--sky-side)" d={`M${width} -12l${side} 10v${height + 2}h-${side}Z`} />
          <g transform={`skewY(${-Math.atan(12 / width) * 180 / Math.PI})`}>
            {Array.from({ length: Math.ceil(height / 8) }, (_, i) =>
              <path key={i} strokeWidth={vertical ? 0.7 : 2} d={`M4 ${i * 8 + 6}h${width - 8}`} />)}
            {Array.from({ length: Math.floor(width / 7) }, (_, i) =>
              <path key={i} strokeWidth={vertical ? 2 : 0.6} d={`M${i * 7 + 4} 4v${height}`} />)}
          </g>
          {Array.from({ length: Math.floor(side / 5) }, (_, i) =>
            <path key={i} d={`M${width + 3 + i * 5} ${-9 + i * 50 / side}v${height + 12}`} />)}
        </g>
      })}
    </g>
  </svg>
}
