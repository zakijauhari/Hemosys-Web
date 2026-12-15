import type { ComponentType } from 'react'
import type { EducationIllustrationKey } from './types'

const svgProps = {
  viewBox: '0 0 320 200',
  role: 'presentation',
  'aria-hidden': true,
  focusable: 'false',
  className: 'h-full w-full',
} as const

function AnemiaIllustration() {
  return (
    <svg {...svgProps}>
      <rect x="8" y="8" width="304" height="184" rx="28" fill="#fff5f6" />
      <circle cx="252" cy="58" r="44" fill="#ffe8eb" />
      <path
        d="M24 132c42-38 76 34 122-4s76 30 150-22"
        fill="none"
        stroke="#f3a6b4"
        strokeWidth="20"
        strokeLinecap="round"
        opacity="0.45"
      />
      <g>
        <circle cx="86" cy="108" r="21" fill="#d94a67" />
        <circle cx="86" cy="108" r="9" fill="#bd2f50" />
        <circle cx="138" cy="126" r="16" fill="#e8738c" />
        <circle cx="138" cy="126" r="7" fill="#bd2f50" />
        <circle cx="188" cy="102" r="18" fill="#d94a67" />
        <circle cx="188" cy="102" r="8" fill="#9e2342" />
        <circle cx="238" cy="134" r="14" fill="#e8738c" />
        <circle cx="238" cy="134" r="6" fill="#bd2f50" />
        <circle cx="278" cy="104" r="11" fill="#f3a6b4" />
      </g>
      <g fill="#f6d9cd">
        <circle cx="120" cy="76" r="5" />
        <circle cx="158" cy="58" r="4" />
        <circle cx="214" cy="70" r="5" />
        <circle cx="260" cy="86" r="4" />
      </g>
      <g fill="#9e2342">
        <circle cx="252" cy="58" r="3" />
        <circle cx="266" cy="46" r="2.5" />
      </g>
    </svg>
  )
}

function IronIllustration() {
  return (
    <svg {...svgProps}>
      <rect x="8" y="8" width="304" height="184" rx="28" fill="#fff5f6" />
      <ellipse cx="160" cy="112" rx="116" ry="62" fill="#ffffff" stroke="#eadfdc" strokeWidth="5" />
      <ellipse cx="160" cy="112" rx="96" ry="48" fill="#fdf8f6" />
      <g>
        <ellipse cx="112" cy="102" rx="36" ry="19" fill="#e8738c" />
        <path d="M74 102l-18-14v28z" fill="#f3a6b4" />
        <circle cx="132" cy="96" r="3" fill="#701f36" />
        <path d="M100 118c10 8 26 8 36 0" fill="none" stroke="#bd2f50" strokeWidth="3" strokeLinecap="round" />
      </g>
      <g fill="#7aa874">
        <path d="M150 132c-18 4-32-6-38-22 18-4 32 6 38 22Z" />
        <path d="M158 132c14 5 28 0 36-12-14-6-30-1-36 12Z" opacity="0.8" />
        <path d="M164 118c-2-14 6-26 20-30 2 14-6 26-20 30Z" opacity="0.7" />
      </g>
      <g fill="#c98b5e">
        <circle cx="196" cy="128" r="7" />
        <circle cx="210" cy="120" r="6" />
        <circle cx="222" cy="130" r="6.5" />
      </g>
      <g>
        <circle cx="232" cy="92" r="22" fill="#f6b26b" />
        <circle cx="232" cy="92" r="16" fill="#ffd8a8" />
        <path d="M232 76v32M216 92h32M221 81l22 22M243 81l-22 22" stroke="#f6b26b" strokeWidth="2.5" />
      </g>
      <circle cx="64" cy="58" r="5" fill="#f6d9cd" />
      <circle cx="78" cy="44" r="3" fill="#f3a6b4" />
      <circle cx="268" cy="152" r="4" fill="#f6d9cd" />
    </svg>
  )
}

function PlateIllustration() {
  return (
    <svg {...svgProps}>
      <rect x="8" y="8" width="304" height="184" rx="28" fill="#fff5f6" />
      <circle cx="160" cy="100" r="84" fill="#ffffff" stroke="#eadfdc" strokeWidth="6" />
      <path d="M160 16a84 84 0 0 0-84 84h84Z" fill="#a8c69f" />
      <path d="M76 100a84 84 0 0 0 84 84v-84Z" fill="#f6b26b" />
      <path d="M160 16a84 84 0 0 1 84 84h-84Z" fill="#f4e3c3" />
      <path d="M244 100a84 84 0 0 1-84 84v-84Z" fill="#f3a6b4" />
      <path d="M160 16v168M76 100h168" stroke="#ffffff" strokeWidth="5" />
      <g fill="#4f7f4a">
        <path d="M112 72c-14 2-24-4-28-16 14-2 24 4 28 16Z" />
        <path d="M120 78c10 4 20 1 26-8-10-4-20-1-26 8Z" opacity="0.8" />
      </g>
      <g fill="#d97b2b">
        <circle cx="114" cy="132" r="8" />
        <circle cx="130" cy="140" r="6" />
        <circle cx="100" cy="142" r="5.5" />
      </g>
      <g fill="#e8d7a8">
        <circle cx="196" cy="62" r="4" />
        <circle cx="210" cy="70" r="3.5" />
        <circle cx="186" cy="74" r="3" />
        <circle cx="204" cy="82" r="3" />
      </g>
      <g>
        <ellipse cx="204" cy="136" rx="24" ry="13" fill="#bd2f50" />
        <path d="M182 136l-12-9v18z" fill="#d94a67" />
        <circle cx="218" cy="133" r="2.5" fill="#701f36" />
      </g>
      <circle cx="270" cy="52" r="6" fill="#f6d9cd" />
      <circle cx="52" cy="150" r="5" fill="#f6d9cd" />
    </svg>
  )
}

function CycleIllustration() {
  const dots = Array.from({ length: 28 }, (_, index) => {
    const column = index % 7
    const row = Math.floor(index / 7)
    return {
      cx: 94 + column * 20,
      cy: 94 + row * 17,
      active: index >= 7 && index <= 11,
    }
  })

  return (
    <svg {...svgProps}>
      <rect x="8" y="8" width="304" height="184" rx="28" fill="#fff5f6" />
      <rect x="58" y="30" width="176" height="142" rx="20" fill="#ffffff" stroke="#eadfdc" strokeWidth="4" />
      <path d="M58 62h176" stroke="#eadfdc" strokeWidth="4" />
      <rect x="58" y="30" width="176" height="34" rx="20" fill="#ffe8eb" />
      <rect x="58" y="50" width="176" height="14" fill="#ffe8eb" />
      <circle cx="82" cy="47" r="4" fill="#d94a67" />
      <circle cx="102" cy="47" r="4" fill="#f3a6b4" />
      {dots.map((dot, index) => (
        <circle
          key={index}
          cx={dot.cx}
          cy={dot.cy}
          r="4.5"
          fill={dot.active ? '#d94a67' : '#eadfdc'}
        />
      ))}
      <g>
        <path
          d="M252 128c0 0-16 18-16 28a16 16 0 0 0 32 0c0-10-16-28-16-28Z"
          fill="#d94a67"
        />
        <circle cx="246" cy="156" r="4" fill="#f3a6b4" />
      </g>
      <path
        d="M270 82a26 26 0 0 1 0 34"
        fill="none"
        stroke="#f3a6b4"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path d="M272 116l-3-10 10 2" fill="none" stroke="#f3a6b4" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function TtdIllustration() {
  return (
    <svg {...svgProps}>
      <rect x="8" y="8" width="304" height="184" rx="28" fill="#fff5f6" />
      <rect x="34" y="58" width="164" height="96" rx="18" fill="#ffe8eb" stroke="#f3a6b4" strokeWidth="4" />
      <g fill="#d94a67">
        <circle cx="66" cy="86" r="12" />
        <circle cx="102" cy="86" r="12" />
        <circle cx="138" cy="86" r="12" />
        <circle cx="174" cy="86" r="12" />
        <circle cx="66" cy="124" r="12" />
        <circle cx="102" cy="124" r="12" />
        <circle cx="138" cy="124" r="12" />
      </g>
      <g fill="#f3a6b4">
        <circle cx="63" cy="82" r="4" />
        <circle cx="99" cy="82" r="4" />
        <circle cx="135" cy="82" r="4" />
        <circle cx="171" cy="82" r="4" />
        <circle cx="63" cy="120" r="4" />
        <circle cx="99" cy="120" r="4" />
        <circle cx="135" cy="120" r="4" />
      </g>
      <g>
        <rect x="224" y="48" width="52" height="76" rx="12" fill="#e8f4fb" stroke="#bcdcea" strokeWidth="4" />
        <path d="M228 86h44v34a8 8 0 0 1-8 8h-28a8 8 0 0 1-8-8Z" fill="#cfe9f7" />
        <path d="M240 64c8 8 16 8 24 0" fill="none" stroke="#8cc3dd" strokeWidth="3" strokeLinecap="round" />
      </g>
      <g>
        <circle cx="252" cy="146" r="20" fill="#d94a67" />
        <circle cx="252" cy="146" r="9" fill="#bd2f50" />
        <path d="M244 146l5 5 9-10" fill="none" stroke="#fff5f6" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <circle cx="44" cy="38" r="6" fill="#f6d9cd" />
      <circle cx="282" cy="36" r="4" fill="#f3a6b4" />
    </svg>
  )
}

const illustrations: Record<EducationIllustrationKey, ComponentType> = {
  anemia: AnemiaIllustration,
  iron: IronIllustration,
  plate: PlateIllustration,
  cycle: CycleIllustration,
  ttd: TtdIllustration,
}

interface EducationIllustrationProps {
  name: EducationIllustrationKey
  className?: string
}

export function EducationIllustration({
  name,
  className,
}: EducationIllustrationProps) {
  const Illustration = illustrations[name]
  return (
    <div className={className}>
      <Illustration />
    </div>
  )
}
