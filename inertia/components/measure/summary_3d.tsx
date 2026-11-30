import { formatMm, type MeasureUnit } from '~/lib/measure-core'

type Props = {
  lengthMm: number | null
  widthMm: number | null
  heightMm: number | null
  unit: MeasureUnit
}

export function Summary3D({ lengthMm, widthMm, heightMm, unit }: Props) {
  const ready = Boolean(lengthMm && widthMm && heightMm)
  return (
    <div className={`measure-3d${ready ? ' is-ready' : ''}`}>
      <svg viewBox="0 0 340 240" role="img" aria-label="Skema kotak 3D dengan dimensi">
        <defs>
          <linearGradient id="measureFaceFront" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.1" />
          </linearGradient>
          <linearGradient id="measureFaceTop" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor="#a78bfa" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#a78bfa" stopOpacity="0.16" />
          </linearGradient>
          <linearGradient id="measureFaceSide" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#6d28d9" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#6d28d9" stopOpacity="0.14" />
          </linearGradient>
        </defs>

        <polygon
          points="70,86 220,86 250,60 100,60"
          fill="url(#measureFaceTop)"
          stroke="#8b5cf6"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <rect
          x="70"
          y="86"
          width="150"
          height="96"
          rx="4"
          fill="url(#measureFaceFront)"
          stroke="#8b5cf6"
          strokeWidth="1.6"
        />
        <polygon
          points="220,86 250,60 250,156 220,182"
          fill="url(#measureFaceSide)"
          stroke="#8b5cf6"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />

        <g className="measure-3d-arrow" stroke="#8b5cf6" strokeWidth="1.2">
          <line x1="70" y1="198" x2="220" y2="198" />
          <path d="M70,198 l7,-4 v8 z" fill="#8b5cf6" stroke="none" />
          <path d="M220,198 l-7,-4 v8 z" fill="#8b5cf6" stroke="none" />
          <line x1="48" y1="86" x2="48" y2="182" />
          <path d="M48,86 l-4,7 h8 z" fill="#8b5cf6" stroke="none" />
          <path d="M48,182 l-4,-7 h8 z" fill="#8b5cf6" stroke="none" />
          <line x1="228" y1="74" x2="258" y2="48" />
          <path d="M228,74 l8,-2 l-4,7 z" fill="#8b5cf6" stroke="none" />
          <path d="M258,48 l-8,2 l4,-7 z" fill="#8b5cf6" stroke="none" />
        </g>

        <text x="145" y="218" textAnchor="middle" className="measure-3d-label">
          Lebar {formatMm(widthMm, unit)}
        </text>
        <text
          x="38"
          y="140"
          textAnchor="middle"
          transform="rotate(-90 38 140)"
          className="measure-3d-label"
        >
          Tinggi {formatMm(heightMm, unit)}
        </text>
        <text x="271" y="112" textAnchor="start" className="measure-3d-label">
          Panjang
        </text>
        <text x="271" y="130" textAnchor="start" className="measure-3d-value">
          {formatMm(lengthMm, unit)}
        </text>

        {!ready && (
          <text x="145" y="138" textAnchor="middle" className="measure-3d-missing">
            Dimensi 3D belum lengkap
          </text>
        )}
      </svg>
    </div>
  )
}
