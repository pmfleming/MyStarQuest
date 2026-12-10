import { createPortal } from 'react-dom'
import type { Theme } from '../contexts/ThemeContext'
import './RotatePhonePrompt.css'

// Covers the app, which stays mounted underneath, while a phone is sideways.
export const RotatePhonePrompt = ({ theme }: { theme: Theme }) =>
  createPortal(
    <div
      className="app-rotate-prompt"
      role="alert"
      style={{
        background: theme.colors.bg,
        backgroundImage: theme.bgPattern,
        color: theme.colors.text,
        fontFamily: theme.fonts.heading,
      }}
    >
      <svg
        viewBox="0 0 160 160"
        aria-hidden="true"
        focusable="false"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <g stroke={theme.colors.secondary} strokeWidth="6">
          <path d="M24.6 48 A64 64 0 0 1 135.4 48" />
          <path d="M122.5 41.6 L135.4 48 L136.3 33.6" />
        </g>
        <g className="app-rotate-prompt-phone">
          <rect
            x="58"
            y="44"
            width="44"
            height="72"
            rx="9"
            fill={theme.colors.surface}
            stroke={theme.colors.primary}
            strokeWidth="5"
          />
          <rect
            x="64"
            y="52"
            width="32"
            height="50"
            rx="4"
            fill={theme.colors.accent}
          />
          <path
            d="M80 69 L82.4 74.8 L88.6 75.2 L83.8 79.2 L85.3 85.3 L80 82 L74.7 85.3 L76.2 79.2 L71.4 75.2 L77.6 74.8 Z"
            fill={theme.colors.primary}
          />
          <circle cx="80" cy="109" r="2.5" fill={theme.colors.primary} />
        </g>
      </svg>
      <p>Turn your phone upright</p>
    </div>,
    document.body
  )
