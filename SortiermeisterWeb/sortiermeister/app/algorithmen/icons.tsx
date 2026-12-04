/** Kleine Symbole für die Bedienung (Linien in der Textfarbe, 24×24). */
const base = {
  width: 24,
  height: 24,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2.4,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

export const IconPlay = () => (
  <svg {...base}>
    <path d="M7 4.5v15l12.5-7.5z" fill="currentColor" />
  </svg>
);

export const IconPause = () => (
  <svg {...base}>
    <rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor" stroke="none" />
    <rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor" stroke="none" />
  </svg>
);

export const IconBack = () => (
  <svg {...base}>
    <path d="M17 5v14L7 12z" fill="currentColor" />
    <path d="M5 5v14" />
  </svg>
);

export const IconForward = () => (
  <svg {...base}>
    <path d="M7 5v14l10-7z" fill="currentColor" />
    <path d="M19 5v14" />
  </svg>
);

export const IconRestart = () => (
  <svg {...base}>
    <path d="M4 12a8 8 0 1 0 2.4-5.7" />
    <path d="M4 4v4.5h4.5" />
  </svg>
);

/** Zwei gekreuzte Pfeile: neu mischen */
export const IconShuffle = () => (
  <svg {...base}>
    <path d="M3 7h3.5c4.5 0 6.5 10 11 10H21" />
    <path d="M3 17h3.5c1.8 0 3-1.6 4.1-3.6M13.4 9.6C14.5 8 15.7 7 17.5 7H21" />
    <path d="M18 4l3 3-3 3M18 14l3 3-3 3" />
  </svg>
);

export const IconCheck = () => (
  <svg {...base}>
    <path d="M5 12.5l4.5 4.5L19 7" />
  </svg>
);
