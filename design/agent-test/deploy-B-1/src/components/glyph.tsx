export type GlyphKind =
  | "needs-review" | "passed" | "failed" | "edited" | "rejected" | "held"
  | "executed" | "proposed" | "unavailable"
  | "run-waiting" | "run-ready" | "run-cancelled";

const R = "currentColor";

export function Glyph({ kind, size = 16 }: { kind: GlyphKind; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 16 16", fill: "none", stroke: R, strokeWidth: 1.5, "aria-hidden": true, focusable: false } as const;
  switch (kind) {
    case "needs-review":
      return (<svg {...common}><circle cx="8" cy="8" r="6.25" /><path d="M8 1.75a6.25 6.25 0 0 0 0 12.5z" fill={R} stroke="none" /></svg>);
    case "passed":
      return (<svg {...common}><circle cx="8" cy="8" r="6.25" /><path d="m5.2 8.2 2 2 3.6-4" strokeLinecap="round" strokeLinejoin="round" /></svg>);
    case "failed":
    case "rejected":
      return (<svg {...common}><circle cx="8" cy="8" r="6.25" /><path d="m5.7 5.7 4.6 4.6M10.3 5.7l-4.6 4.6" strokeLinecap="round" /></svg>);
    case "edited":
      return (<svg {...common}><circle cx="8" cy="8" r="6.25" /><path d="M8 4.9 11 10.6H5z" strokeLinejoin="round" /></svg>);
    case "held":
      return (<svg {...common}><circle cx="8" cy="8" r="6.25" /><path d="M6.4 5.6v4.8M9.6 5.6v4.8" strokeLinecap="round" /></svg>);
    case "executed":
      return (<svg {...common}><circle cx="8" cy="8" r="6.25" fill={R} /></svg>);
    case "proposed":
      return (<svg {...common}><circle cx="8" cy="8" r="6.25" strokeDasharray="1.5 2.2" /></svg>);
    case "unavailable":
      return (<svg {...common}><path d="M8 1.6 14.4 8 8 14.4 1.6 8z" strokeDasharray="2.4 2" strokeLinejoin="round" /></svg>);
    case "run-waiting":
      return (<svg {...common}><rect x="2" y="2" width="12" height="12" rx="2" /><path d="M2 2h6v12H2z" fill={R} stroke="none" /></svg>);
    case "run-cancelled":
      return (<svg {...common}><rect x="2" y="2" width="12" height="12" rx="2" /></svg>);
    case "run-ready":
      return (<svg {...common}><rect x="2" y="2" width="12" height="12" rx="2" strokeDasharray="2.5 2" /></svg>);
  }
}
