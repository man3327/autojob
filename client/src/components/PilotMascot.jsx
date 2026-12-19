export function HeroMascot() {
  return (
    <svg
      width="170"
      height="160"
      viewBox="0 0 180 170"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Cute chibi shark-hoodie pilot buddy */}
      <circle cx="92" cy="88" r="64" fill="#ffffff" fillOpacity="0.16" />
      {/* Hoodie body */}
      <path
        d="M52 152C52 124 68 112 92 112C116 112 132 124 132 152H52Z"
        fill="#3B5B82"
        stroke="#ffffff"
        strokeWidth="3"
      />
      {/* Cute white collar */}
      <path d="M74 114L92 130L110 114" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" />
      {/* Hoodie ears / fin */}
      <path
        d="M84 18L94 4L104 20"
        fill="#4A6D96"
        stroke="#ffffff"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* Head / Hoodie */}
      <circle cx="92" cy="68" r="44" fill="#4A6D96" stroke="#ffffff" strokeWidth="3.5" />
      {/* Face */}
      <circle cx="92" cy="72" r="33" fill="#FFF4EC" />
      {/* Shark teeth trim on hoodie top */}
      <path
        d="M65 44L72 52L79 42L86 51L93 41L100 51L107 42L114 52L119 44"
        stroke="#ffffff"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Happy eyes */}
      <circle cx="79" cy="72" r="4.5" fill="#2C435E" />
      <circle cx="105" cy="72" r="4.5" fill="#2C435E" />
      <circle cx="77.5" cy="70.5" r="1.5" fill="#ffffff" />
      <circle cx="103.5" cy="70.5" r="1.5" fill="#ffffff" />
      {/* Rosy cheeks */}
      <ellipse cx="70" cy="80" rx="5.5" ry="3" fill="#FCA5A5" fillOpacity="0.7" />
      <ellipse cx="114" cy="80" rx="5.5" ry="3" fill="#FCA5A5" fillOpacity="0.7" />
      {/* Cute smile */}
      <path
        d="M86 81C89 85 95 85 98 81"
        stroke="#2C435E"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      {/* Little waving hand */}
      <circle cx="136" cy="108" r="10" fill="#FFF4EC" stroke="#ffffff" strokeWidth="2.5" />
      {/* Paper plane buddy */}
      <path
        d="M142 36L168 24L154 50L148 40L142 36Z"
        fill="#ffffff"
        stroke="#2C435E"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function MiniChibi({ variant = "happy" }) {
  return (
    <svg width="64" height="64" viewBox="0 0 80 80" fill="none" aria-hidden="true">
      <circle cx="40" cy="40" r="34" fill="#EBF3FC" stroke="#5A799C" strokeWidth="2.5" />
      {variant === "cat" && (
        <>
          <path d="M18 26L24 10L34 22" fill="#5A799C" />
          <path d="M62 26L56 10L46 22" fill="#5A799C" />
        </>
      )}
      <circle cx="40" cy="42" r="22" fill="#FFF4EC" />
      <circle cx="32" cy="41" r="3" fill="#2C435E" />
      <circle cx="48" cy="41" r="3" fill="#2C435E" />
      <ellipse cx="26" cy="46" rx="4" ry="2.2" fill="#FCA5A5" fillOpacity="0.7" />
      <ellipse cx="54" cy="46" rx="4" ry="2.2" fill="#FCA5A5" fillOpacity="0.7" />
      <path d="M36 48C38 51 42 51 44 48" stroke="#2C435E" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}
