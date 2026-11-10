import type { ReactNode } from 'react'
import type { AppId, Node } from './os-store'

/** Squircle app icon: base gradient, top sheen, inner hairline, glyph. */
function Squircle({ id, from, to, children, light }: { id: string; from: string; to: string; children: ReactNode; light?: boolean }) {
  return (
    <svg viewBox="0 0 64 64" className="app-icon" aria-hidden="true">
      <defs>
        <linearGradient id={`b-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={from} />
          <stop offset="1" stopColor={to} />
        </linearGradient>
        <linearGradient id={`s-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity={light ? 0.7 : 0.32} />
          <stop offset=".5" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d="M32 2c17 0 23 0 26.5 3.5S62 15 62 32s0 23-3.5 26.5S49 62 32 62 9 62 5.5 58.5 2 49 2 32 2 9 5.5 5.5 15 2 32 2z" fill={`url(#b-${id})`} />
      <path d="M32 2c17 0 23 0 26.5 3.5S62 15 62 32H2C2 15 2 9 5.5 5.5S15 2 32 2z" fill={`url(#s-${id})`} />
      <path d="M32 2.5c17 0 22.8 0 26.1 3.4S61.5 15 61.5 32s0 22.8-3.4 26.1S49 61.5 32 61.5 9.2 61.5 5.9 58.1 2.5 49 2.5 32 2.5 9.2 5.9 5.9 15 2.5 32 2.5z" fill="none" stroke="#fff" strokeOpacity=".22" />
      {children}
    </svg>
  )
}

export function AppIcon({ app }: { app: AppId }) {
  switch (app) {
    case 'finder':
      return (
        <Squircle id="fi" from="#7CC0FF" to="#1E6FE0">
          <path d="M16 22h11l4 4h17v20a3 3 0 0 1-3 3H19a3 3 0 0 1-3-3z" fill="#fff" fillOpacity=".95" />
          <path d="M16 28h32v18a3 3 0 0 1-3 3H19a3 3 0 0 1-3-3z" fill="#D7EBFF" />
        </Squircle>
      )
    case 'preview':
    case 'text':
      return (
        <Squircle id={app} from="#FDFDFE" to="#C9D1DD" light>
          <path d="M20 12h18l8 8v32H20z" fill="#fff" stroke="#AEB8C6" />
          <path d="M38 12v8h8" fill="#E7ECF3" stroke="#AEB8C6" />
          {app === 'text' ? (
            <g stroke="#7D8899" strokeWidth="1.6" strokeLinecap="round">
              <path d="M25 28h16M25 33h16M25 38h12M25 43h14" />
            </g>
          ) : (
            <>
              <rect x="24" y="27" width="18" height="13" rx="2" fill="#5FA8E8" />
              <path d="M24 38l5-5 4 4 3-3 6 6v1H24z" fill="#2E9E5B" />
              <circle cx="37.5" cy="31" r="2" fill="#FFE27A" />
            </>
          )}
        </Squircle>
      )
    case 'image':
      return (
        <Squircle id="im" from="#FFFFFF" to="#E3E7EE" light>
          {['#FF5F57', '#FEBC2E', '#28C840', '#2E9BFF', '#B05CFF', '#FF6FB1'].map((c, i) => (
            <ellipse key={c} cx="32" cy="21" rx="6" ry="11" fill={c} fillOpacity=".85" transform={`rotate(${i * 60} 32 32)`} />
          ))}
        </Squircle>
      )
    case 'depth':
      return (
        <Squircle id="de" from="#7B8CFF" to="#2A2F8F">
          <g fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round">
            <path d="M32 13l15 8.5v17L32 47l-15-8.5v-17z" />
            <path d="M17 21.5L32 30l15-8.5M32 30v17" strokeOpacity=".75" />
          </g>
          {Array.from({ length: 9 }).map((_, i) => (
            <circle key={i} cx={22 + (i % 3) * 10} cy={50 + Math.floor(i / 3) * 0} r="1.4" fill="#B9C3FF" opacity={0.4 + (i % 3) * 0.25} />
          ))}
        </Squircle>
      )
    case 'sleep':
      return (
        <Squircle id="sl" from="#3B2F7A" to="#0F0C26">
          <path d="M40 18a14 14 0 1 0 8 23 12 12 0 0 1-8-23z" fill="#FFE9A8" />
          <path d="M22 44h13v4a4 4 0 0 1-4 4h-5a4 4 0 0 1-4-4z" fill="#fff" />
          <path d="M35 45h2a2.5 2.5 0 0 1 0 5h-2" fill="none" stroke="#fff" strokeWidth="1.6" />
          <path d="M26 40c0-2 2-2 2-4M30 40c0-2 2-2 2-4" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="1.4" strokeLinecap="round" />
        </Squircle>
      )
    case 'split':
      return (
        <Squircle id="sp" from="#5EE0A0" to="#13824F">
          <path d="M21 12h22v40l-3.7-2.6-3.6 2.6-3.7-2.6-3.6 2.6-3.7-2.6L21 52z" fill="#fff" />
          <g stroke="#13824F" strokeWidth="1.8" strokeLinecap="round">
            <path d="M26 21h12M26 27h12M26 33h8" />
          </g>
          <path d="M26 40h12" stroke="#13824F" strokeWidth="2.4" strokeLinecap="round" strokeDasharray="2 3" />
        </Squircle>
      )
    case 'terminal':
      return (
        <Squircle id="te" from="#3A3F48" to="#0B0D11">
          <rect x="12" y="15" width="40" height="34" rx="5" fill="#0B0D11" stroke="#fff" strokeOpacity=".15" />
          <path d="M19 27l6 5-6 5" fill="none" stroke="#7DE3A8" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M29 38h12" stroke="#7DE3A8" strokeWidth="2.4" strokeLinecap="round" />
        </Squircle>
      )
    case 'camera':
      return (
        <Squircle id="ca" from="#4A505B" to="#15181D">
          <circle cx="32" cy="32" r="15" fill="#0B0D11" stroke="#9AA3B0" strokeWidth="2" />
          <circle cx="32" cy="32" r="9" fill="#1B2A44" />
          <circle cx="32" cy="32" r="5" fill="#0B0D11" />
          <circle cx="28.5" cy="28.5" r="2.4" fill="#9CCBFF" fillOpacity=".8" />
          <circle cx="46" cy="18" r="2.4" fill="#28C840" />
        </Squircle>
      )
    case 'forecast':
      return (
        <Squircle id="fc" from="#5B85E8" to="#1F3D9C">
          <path d="M14 44l9-11 8 6 9-15 10 9" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M40 24l10 9" fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth="3" strokeLinecap="round" strokeDasharray="1 5" />
          <circle cx="40" cy="24" r="3.4" fill="#FFE27A" />
          <path d="M12 50h40" stroke="#fff" strokeOpacity=".35" strokeWidth="1.6" strokeLinecap="round" />
        </Squircle>
      )
    case 'xray':
      return (
        <Squircle id="xr" from="#24D3C2" to="#0E6E7F">
          <circle cx="29" cy="29" r="12" fill="none" stroke="#fff" strokeWidth="3.2" />
          <path d="M38 38l11 11" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
          <path d="M23 29h12M29 23v12" stroke="#fff" strokeOpacity=".7" strokeWidth="2" strokeLinecap="round" />
        </Squircle>
      )
    case 'launchpad':
      return (
        <Squircle id="la" from="#F2F4F8" to="#B9C0CC" light>
          {['#FF5F57', '#FEBC2E', '#28C840', '#2E9BFF', '#B05CFF', '#FF6FB1', '#14C8C8', '#FF8A3D', '#6E7BFF'].map((c, i) => (
            <rect key={c} x={15 + (i % 3) * 12} y={15 + Math.floor(i / 3) * 12} width="9" height="9" rx="2.6" fill={c} />
          ))}
        </Squircle>
      )
  }
}

export function NodeIcon({ node }: { node: Node }) {
  if (node.kind === 'folder')
    return (
      <svg viewBox="0 0 64 54" className="node-icon" aria-hidden="true">
        <defs>
          <linearGradient id="fold" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#8EC9FF" />
            <stop offset="1" stopColor="#4C9BEF" />
          </linearGradient>
        </defs>
        <path d="M4 8a4 4 0 0 1 4-4h15l5 5h28a4 4 0 0 1 4 4v33a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" fill="#5FA6EE" />
        <path d="M4 16a4 4 0 0 1 4-4h48a4 4 0 0 1 4 4v30a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" fill="url(#fold)" />
        <path d="M4 16a4 4 0 0 1 4-4h48a4 4 0 0 1 4 4" fill="none" stroke="#fff" strokeOpacity=".5" />
      </svg>
    )
  if (node.kind === 'img')
    return (
      <span className="node-thumb">
        <img src={node.src} alt="" draggable={false} />
      </span>
    )
  return (
    <svg viewBox="0 0 48 60" className="node-icon doc" aria-hidden="true">
      <path d="M4 3h28l12 12v42H4z" fill="#fff" stroke="#C3CAD5" />
      <path d="M32 3v12h12" fill="#EEF1F5" stroke="#C3CAD5" />
      {node.kind === 'pdf' ? (
        <>
          <g stroke="#D3D8E0" strokeWidth="1.4">
            <path d="M10 22h24M10 27h28M10 32h20" />
          </g>
          <rect x="8" y="40" width="22" height="11" rx="2" fill="#E0443A" />
          <text x="19" y="48.3" fontSize="7.5" fontWeight="800" fill="#fff" textAnchor="middle" fontFamily="Manrope, system-ui">
            PDF
          </text>
        </>
      ) : (
        <g stroke="#9AA3B0" strokeWidth="1.4" strokeLinecap="round">
          <path d="M10 22h24M10 28h28M10 34h22M10 40h26M10 46h16" />
        </g>
      )}
    </svg>
  )
}
