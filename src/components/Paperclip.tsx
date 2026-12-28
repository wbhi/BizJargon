export function Paperclip() {
  return (
    <svg
      width="62"
      height="152"
      viewBox="0 0 62 152"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="pointer-events-none select-none"
      style={{
        filter: 'drop-shadow(1px 5px 5px rgba(18, 19, 17, 0.22))',
      }}
    >
      <defs>
        <linearGradient id="clipMetal" x1="4" y1="0" x2="58" y2="152" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#c4c8cc" />
          <stop offset="22%" stopColor="#6c7177" />
          <stop offset="48%" stopColor="#dfe2e5" />
          <stop offset="72%" stopColor="#5e6369" />
          <stop offset="100%" stopColor="#a7acb2" />
        </linearGradient>
        <linearGradient id="clipHighlight" x1="14" y1="6" x2="48" y2="140" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.88" />
          <stop offset="38%" stopColor="#ffffff" stopOpacity="0.14" />
          <stop offset="74%" stopColor="#ffffff" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.16" />
        </linearGradient>
      </defs>

      {/* Contact shadow */}
      <path
        d="M40 36 V114 C40 132 19 132 19 114 V22 C19 8 44 8 44 22 V100 C44 112 29 112 29 100 V38"
        stroke="rgba(18, 19, 17, 0.14)"
        strokeWidth="7.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        transform="translate(2, 4)"
      />

      {/* Main metallic wire */}
      <path
        d="M40 36 V114 C40 132 19 132 19 114 V22 C19 8 44 8 44 22 V100 C44 112 29 112 29 100 V38"
        stroke="url(#clipMetal)"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Specular highlight */}
      <path
        d="M39.3 37 V113 C39.3 129.8 19.7 129.8 19.7 113 V22.5 C19.7 9.6 43.3 9.6 43.3 22.5 V99 C43.3 109.8 29.7 109.8 29.7 99 V39"
        stroke="url(#clipHighlight)"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
