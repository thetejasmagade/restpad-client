/** One-colour drawings for the service tiles on the landing page. */

const MONO = "var(--font-mono), ui-monospace, Menlo, monospace";

export function ServiceArt({ id }: { id: string }) {
  const navy = { stroke: "#2a4680", strokeWidth: 3, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  switch (id) {
    case "mock-apis":
      return (
        <svg viewBox="0 0 200 110" aria-hidden="true">
          <rect x="10" y="10" width="180" height="90" rx="18" fill="#172554" />
          <text x="28" y="48" fontFamily={MONO} fontSize="15" fill="#c7d4ee">{'{ "id": 1,'}</text>
          <text x="40" y="76" fontFamily={MONO} fontSize="15" fill="#fff">{'"name": "Maya" }'}</text>
        </svg>
      );
    case "object-storage":
      return (
        <svg viewBox="0 0 200 110" aria-hidden="true">
          <ellipse cx="100" cy="30" rx="44" ry="13" fill="#dfe6f4" {...navy} />
          <path d="M56 30 L64 88 Q100 102 136 88 L144 30" fill="#fff" {...navy} />
        </svg>
      );
    case "cron-jobs":
      return (
        <svg viewBox="0 0 200 110" aria-hidden="true">
          <circle cx="100" cy="56" r="42" fill="#fff" {...navy} />
          <path d="M100 30 V56 L120 68" fill="none" {...navy} strokeWidth={4} />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 200 110" aria-hidden="true">
          <circle cx="100" cy="22" r="13" fill="#2a4680" />
          <path d="M100 35 L52 78 M100 35 V78 M100 35 L148 78" {...navy} />
          <circle cx="52" cy="84" r="11" fill="#fff" {...navy} />
          <circle cx="100" cy="84" r="11" fill="#fff" {...navy} />
          <circle cx="148" cy="84" r="11" fill="#fff" {...navy} />
        </svg>
      );
  }
}
