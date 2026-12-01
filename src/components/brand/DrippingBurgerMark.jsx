import { useId } from 'react';
import { motion } from 'framer-motion';

export default function DrippingBurgerMark({ shouldReduceMotion }) {
  const gradientId = `navbar-burger-${useId().replace(/:/g, '')}`;

  return (
    <motion.svg
      aria-hidden="true"
      viewBox="0 0 64 88"
      className="h-[76px] w-16 overflow-visible drop-shadow-[0_3px_8px_rgba(0,0,0,0.5)]"
      whileHover={shouldReduceMotion ? undefined : { scale: 1.05 }}
      whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
    >
      <defs>
        <linearGradient id={`${gradientId}-bun`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="28%" stopColor="#FBBF24" />
          <stop offset="72%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#92400E" />
        </linearGradient>
        <linearGradient id={`${gradientId}-cheese`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FEF9C3" />
          <stop offset="28%" stopColor="#FDE047" />
          <stop offset="68%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
        <linearGradient id={`${gradientId}-patty`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#78350F" />
          <stop offset="100%" stopColor="#2B1007" />
        </linearGradient>
      </defs>

      <g>
        {!shouldReduceMotion && (
          <g
            className="navbar-burger-steam"
            fill="none"
            stroke="#FDECC8"
            strokeLinecap="round"
            strokeWidth="1.1"
          >
            <path d="M24 28 C20 23 27 21 24 16 C22 13 25 10 27 8" />
            <path d="M34 27 C38 23 31 20 35 15 C37 12 34 9 33 7" />
          </g>
        )}

        <motion.g
          animate={shouldReduceMotion ? undefined : { y: [0, 0.7, 0, 0] }}
          transition={shouldReduceMotion ? undefined : {
            duration: 8.4,
            times: [0, 0.18, 0.32, 1],
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        >
          <path
            d="M9 25 C9 14 18 7 32 7 C46 7 55 14 55 25 C46 28 18 28 9 25 Z"
            fill={`url(#${gradientId}-bun)`}
            stroke="#FDE68A"
            strokeOpacity="0.35"
            strokeWidth="1"
          />
          <path
            d="M14 20 C17 13 24 11 31 11"
            fill="none"
            stroke="#FFFBEB"
            strokeLinecap="round"
            strokeOpacity="0.55"
            strokeWidth="1.5"
          />
          <path
            d="M12 24 C23 26 43 26 52 24"
            fill="none"
            stroke="#78350F"
            strokeLinecap="round"
            strokeOpacity="0.38"
            strokeWidth="1.2"
          />
          <path d="M17 21 C20 22 22 22 24 21 M39 23 C42 24 45 23 47 22" fill="none" stroke="#B45309" strokeWidth="0.7" opacity="0.6" />
          <ellipse cx="19" cy="18" rx="1.8" ry="0.9" fill="#FFF7D6" transform="rotate(-24 19 18)" />
          <ellipse cx="27" cy="14" rx="1.8" ry="0.9" fill="#FFF7D6" transform="rotate(8 27 14)" />
          <ellipse cx="36" cy="14" rx="1.8" ry="0.9" fill="#FFF7D6" transform="rotate(20 36 14)" />
          <ellipse cx="44" cy="18" rx="1.8" ry="0.9" fill="#FFF7D6" transform="rotate(-12 44 18)" />
          <ellipse cx="32" cy="20" rx="1.4" ry="0.75" fill="#FFF7D6" transform="rotate(-8 32 20)" />
        </motion.g>

        <path
          d="M7 25 C10 22 14 27 18 24 C22 21 25 27 29 24 C33 21 36 27 40 24 C44 21 48 27 52 24 C55 22 57 24 58 26 L56 31 C52 34 49 29 45 32 C41 35 37 29 33 32 C29 35 25 29 21 32 C17 35 12 30 8 32 Z"
          fill="#22A447"
          stroke="#86EFAC"
          strokeWidth="0.8"
        />
        <path d="M10 29 C20 31 44 29 54 30" fill="none" stroke="#166534" strokeWidth="1" opacity="0.7" />
        <path d="M13 32 C19 31 22 34 27 32 M39 32 C44 31 48 34 53 32" fill="none" stroke="#BBF7D0" strokeLinecap="round" strokeWidth="0.8" opacity="0.8" />

        <path d="M9 30 C21 28 43 29 55 31 L54 36 C42 38 21 37 10 36 Z" fill={`url(#${gradientId}-patty)`} />
        <path d="M12 32 C22 31 43 32 52 33" fill="none" stroke="#B45309" strokeWidth="1" opacity="0.7" />
        <path d="M17 34 L20 33 M31 35 L34 34 M44 34 L47 33" stroke="#F59E0B" strokeLinecap="round" strokeWidth="0.8" opacity="0.75" />
        <path d="M11 37 C22 35 42 36 53 38 L52 42 C41 44 22 43 12 42 Z" fill="#351408" />
        <path d="M13 39 C24 38 40 39 50 40" fill="none" stroke="#92400E" strokeWidth="0.8" opacity="0.75" />
        <path d="M19 41 L22 40 M37 42 L40 41" stroke="#B45309" strokeLinecap="round" strokeWidth="0.8" opacity="0.75" />
        <path
          className="navbar-cheese-pool"
          d="M12 40 C22 38 42 39 52 41 L51 44 C40 45 22 44 13 43 Z"
          fill={`url(#${gradientId}-cheese)`}
        />
        <path
          d="M15 40 C24 39 41 40 49 41"
          fill="none"
          stroke="#FFFBEB"
          strokeLinecap="round"
          strokeOpacity="0.72"
          strokeWidth="0.8"
        />

        <path
          d="M10 42 C20 44 44 43 54 42 C54 48 49 51 43 52 H21 C15 51 10 48 10 42 Z"
          fill={`url(#${gradientId}-bun)`}
          stroke="#F59E0B"
          strokeWidth="0.8"
        />
        <path d="M16 47 C22 49 41 49 48 47" fill="none" stroke="#FEF3C7" strokeWidth="1" opacity="0.35" />
      </g>

      <g transform="translate(32 30) scale(0.56 1.2)">
        <path
          d="M -42 2 C -26 0 -12 1 0 2 C 14 0 28 1 42 3 L 41 8 C 33 11 27 7 20 9 C 13 12 16 22 8 26 C 1 30 -5 26 -9 20 C -14 14 -19 13 -25 17 C -32 21 -38 16 -42 10 Z"
          fill={`url(#${gradientId}-cheese)`}
          stroke="#FDE047"
          strokeWidth="0.8"
        />
        <path
          d="M -35 4 C -15 3 15 3 35 5"
          fill="none"
          stroke="#FFFBEB"
          strokeLinecap="round"
          strokeOpacity="0.75"
          strokeWidth="1.5"
        />
        <path
          className="navbar-cheese-stream"
          d="M -42 2 C -26 0 -12 1 0 2 C 14 0 28 1 42 3 L 41 8 C 33 11 27 7 20 9 C 13 12 16 22 8 26 C 1 30 -5 26 -9 20 C -14 14 -19 13 -25 17 C -32 21 -38 16 -42 10 Z"
          fill={`url(#${gradientId}-cheese)`}
        />
        <g className="navbar-cheese-drop navbar-cheese-drop--first">
          <ellipse className="navbar-cheese-impact" cx="-9" cy="55" rx="4" ry="1.4" fill={`url(#${gradientId}-cheese)`} />
          <ellipse className="navbar-cheese-drop-body" cx="-9" cy="36" rx="2.6" ry="3.5" fill={`url(#${gradientId}-cheese)`} />
          <ellipse cx="-10" cy="34.8" rx="0.8" ry="1.2" fill="#FFFBEB" opacity="0.95" />
        </g>
        <g className="navbar-cheese-drop navbar-cheese-drop--second">
          <ellipse className="navbar-cheese-impact" cx="9" cy="55" rx="3.5" ry="1.2" fill={`url(#${gradientId}-cheese)`} />
          <ellipse className="navbar-cheese-drop-body" cx="9" cy="36" rx="2.3" ry="3.1" fill={`url(#${gradientId}-cheese)`} />
          <ellipse cx="8.2" cy="35" rx="0.7" ry="1" fill="#FFFBEB" opacity="0.95" />
        </g>
      </g>
    </motion.svg>
  );
}
