export type DecisionState =
  | "proposed"
  | "needs-review"
  | "approved"
  | "edited"
  | "rejected"
  | "expired";

export type RunState = "waiting" | "ready" | "cancelled";

const S = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

export function Glyph({ state, size = 16 }: { state: DecisionState; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" focusable="false" className="shrink-0">
      {state === "proposed" ? (
        <circle cx="8" cy="8" r="6.25" {...S} strokeDasharray="1.6 2.4" />
      ) : (
        <circle cx="8" cy="8" r="6.25" {...S} />
      )}
      {state === "needs-review" && <path d="M8 1.75A6.25 6.25 0 0 0 8 14.25Z" fill="currentColor" />}
      {state === "approved" && <path d="M5.2 8.2l2 2 3.6-4.2" {...S} />}
      {state === "edited" && <path d="M8 5L11 10.8H5Z" {...S} />}
      {state === "rejected" && <path d="M5.8 5.8l4.4 4.4M10.2 5.8l-4.4 4.4" {...S} />}
      {state === "expired" && (
        <path
          d="M5.8 4.8h4.4M5.8 11.2h4.4M6.1 4.8c0 2.2 3.8 2 3.8 6.4M9.9 4.8c0 2.2-3.8 2-3.8 6.4"
          {...S}
          strokeWidth={1.25}
        />
      )}
    </svg>
  );
}

export function RunGlyph({ state, size = 16 }: { state: RunState; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" focusable="false" className="shrink-0">
      <rect x="2" y="2" width="12" height="12" rx="2" {...S} />
      {state === "waiting" && <path d="M2 2h6v12H2Z" fill="currentColor" />}
    </svg>
  );
}

export function CheckIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false" className="shrink-0">
      <path d="M3.5 8.4l3 3 6-6.6" {...S} />
    </svg>
  );
}
