export const GLYPHS = {
  "proposed": {
    "family": "decision",
    "label": "Proposed",
    "role": "neutral",
    "sizes": {
      "12": "<circle cx=\"6\" cy=\"6\" r=\"5.12\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.25\" stroke-dasharray=\"1.8 1.6\"/>",
      "16": "<circle cx=\"8\" cy=\"8\" r=\"6.75\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-dasharray=\"1.9 1.7\"/>",
      "20": "<circle cx=\"10\" cy=\"10\" r=\"8.62\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-dasharray=\"2.38 2.12\"/>"
    }
  },
  "needs-review": {
    "family": "decision",
    "label": "Needs review",
    "role": "attention",
    "sizes": {
      "12": "<circle cx=\"6\" cy=\"6\" r=\"5.12\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.25\"/><path d=\"M6 0.88 A5.12 5.12 0 0 0 6 11.12 Z\" fill=\"currentColor\" fill-rule=\"evenodd\"/>",
      "16": "<circle cx=\"8\" cy=\"8\" r=\"6.75\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\"/><path d=\"M8 1.25 A6.75 6.75 0 0 0 8 14.75 Z\" fill=\"currentColor\" fill-rule=\"evenodd\"/>",
      "20": "<circle cx=\"10\" cy=\"10\" r=\"8.62\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\"/><path d=\"M10 1.38 A8.62 8.62 0 0 0 10 18.62 Z\" fill=\"currentColor\" fill-rule=\"evenodd\"/>"
    }
  },
  "approved": {
    "family": "decision",
    "label": "Approved",
    "role": "positive",
    "sizes": {
      "12": "<circle cx=\"6\" cy=\"6\" r=\"5.12\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.25\"/><path d=\"M3.82 6.23 L5.4 7.73 L8.25 4.57\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.25\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
      "16": "<circle cx=\"8\" cy=\"8\" r=\"6.75\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\"/><path d=\"M5.1 8.3 L7.2 10.3 L11 6.1\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
      "20": "<circle cx=\"10\" cy=\"10\" r=\"8.62\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\"/><path d=\"M6.38 10.38 L9 12.88 L13.75 7.62\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>"
    }
  },
  "edited": {
    "family": "decision",
    "label": "Edited before running",
    "role": "positive",
    "sizes": {
      "12": "<circle cx=\"6\" cy=\"6\" r=\"5.12\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.25\"/><path d=\"M6 3.6 L8.4 7.95 L3.6 7.95 Z\" fill=\"currentColor\" fill-rule=\"evenodd\"/>",
      "16": "<circle cx=\"8\" cy=\"8\" r=\"6.75\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\"/><path d=\"M8 5.2 L10.9 10.4 L5.1 10.4 Z\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
      "20": "<circle cx=\"10\" cy=\"10\" r=\"8.62\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\"/><path d=\"M10 6.5 L13.62 13 L6.38 13 Z\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>"
    }
  },
  "rejected": {
    "family": "decision",
    "label": "Rejected",
    "role": "negative",
    "sizes": {
      "12": "<circle cx=\"6\" cy=\"6\" r=\"5.12\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.25\"/><path d=\"M4.28 4.28 L7.73 7.73 M7.73 4.28 L4.28 7.73\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.25\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
      "16": "<circle cx=\"8\" cy=\"8\" r=\"6.75\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\"/><path d=\"M5.7 5.7 L10.3 10.3 M10.3 5.7 L5.7 10.3\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
      "20": "<circle cx=\"10\" cy=\"10\" r=\"8.62\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\"/><path d=\"M7.12 7.12 L12.88 12.88 M12.88 7.12 L7.12 12.88\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>"
    }
  },
  "held": {
    "family": "decision",
    "label": "Held",
    "role": "neutral",
    "sizes": {
      "12": "<circle cx=\"6\" cy=\"6\" r=\"5.12\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.25\"/><path d=\"M4.88 4.2 V7.8 M7.12 4.2 V7.8\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.25\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
      "16": "<circle cx=\"8\" cy=\"8\" r=\"6.75\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\"/><path d=\"M6.5 5.6 V10.4 M9.5 5.6 V10.4\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
      "20": "<circle cx=\"10\" cy=\"10\" r=\"8.62\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\"/><path d=\"M8.12 7 V13 M11.88 7 V13\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>"
    }
  },
  "executed": {
    "family": "decision",
    "label": "Executed",
    "role": "positive",
    "sizes": {
      "12": "<path d=\"M0.25 6 a5.75 5.75 0 1 0 11.5 0 a5.75 5.75 0 1 0 -11.5 0 Z\" fill=\"currentColor\" fill-rule=\"evenodd\"/>",
      "16": "<path d=\"M0.5 8 a7.5 7.5 0 1 0 15 0 a7.5 7.5 0 1 0 -15 0 Z\" fill=\"currentColor\" fill-rule=\"evenodd\"/>",
      "20": "<path d=\"M0.5 10 a9.5 9.5 0 1 0 19 0 a9.5 9.5 0 1 0 -19 0 Z\" fill=\"currentColor\" fill-rule=\"evenodd\"/>"
    }
  },
  "executed-buy": {
    "family": "decision",
    "label": "Bought",
    "role": "positive",
    "sizes": {
      "12": "<path d=\"M0.25 6 a5.75 5.75 0 1 0 11.5 0 a5.75 5.75 0 1 0 -11.5 0 Z M6 3.68 L8.32 7.65 L3.68 7.65 Z\" fill=\"currentColor\" fill-rule=\"evenodd\"/>",
      "16": "<path d=\"M0.5 8 a7.5 7.5 0 1 0 15 0 a7.5 7.5 0 1 0 -15 0 Z M8 4.9 L11.1 10.2 L4.9 10.2 Z\" fill=\"currentColor\" fill-rule=\"evenodd\"/>",
      "20": "<path d=\"M0.5 10 a9.5 9.5 0 1 0 19 0 a9.5 9.5 0 1 0 -19 0 Z M10 6.12 L13.88 12.75 L6.12 12.75 Z\" fill=\"currentColor\" fill-rule=\"evenodd\"/>"
    }
  },
  "executed-sell": {
    "family": "decision",
    "label": "Sold",
    "role": "positive",
    "sizes": {
      "12": "<path d=\"M0.25 6 a5.75 5.75 0 1 0 11.5 0 a5.75 5.75 0 1 0 -11.5 0 Z M6 8.32 L3.68 4.35 L8.32 4.35 Z\" fill=\"currentColor\" fill-rule=\"evenodd\"/>",
      "16": "<path d=\"M0.5 8 a7.5 7.5 0 1 0 15 0 a7.5 7.5 0 1 0 -15 0 Z M8 11.1 L4.9 5.8 L11.1 5.8 Z\" fill=\"currentColor\" fill-rule=\"evenodd\"/>",
      "20": "<path d=\"M0.5 10 a9.5 9.5 0 1 0 19 0 a9.5 9.5 0 1 0 -19 0 Z M10 13.88 L6.12 7.25 L13.88 7.25 Z\" fill=\"currentColor\" fill-rule=\"evenodd\"/>"
    }
  },
  "expired": {
    "family": "decision",
    "label": "Expired",
    "role": "neutral",
    "sizes": {
      "12": "<circle cx=\"6\" cy=\"6\" r=\"5.12\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.25\"/><path d=\"M3.5 3.1 H8.5 V4.1 L6.7 6 L8.5 7.9 V8.9 H3.5 V7.9 L5.3 6 L3.5 4.1 Z\" fill=\"currentColor\" fill-rule=\"evenodd\"/>",
      "16": "<circle cx=\"8\" cy=\"8\" r=\"6.75\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\"/><path d=\"M5.6 5.2 H10.4 L5.6 10.8 H10.4 Z\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
      "20": "<circle cx=\"10\" cy=\"10\" r=\"8.62\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\"/><path d=\"M7 6.5 H13 L7 13.5 H13 Z\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>"
    }
  },
  "unavailable": {
    "family": "fault",
    "label": "Unavailable",
    "role": "unavailable",
    "sizes": {
      "12": "<path d=\"M6 0.88 L11.12 6 L6 11.12 L0.88 6 Z\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.25\" stroke-linejoin=\"round\" stroke-dasharray=\"1.65 1.2\"/>",
      "16": "<path d=\"M8 1.25 L14.75 8 L8 14.75 L1.25 8 Z\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linejoin=\"round\" stroke-dasharray=\"2.2 1.6\"/>",
      "20": "<path d=\"M10 1.38 L18.62 10 L10 18.62 L1.38 10 Z\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linejoin=\"round\" stroke-dasharray=\"2.75 2\"/>"
    }
  },
  "not-executed": {
    "family": "fault",
    "label": "Approved, not executed",
    "role": "fault",
    "sizes": {
      "12": "<path d=\"M6 0.25 L11.75 6 L6 11.75 L0.25 6 Z M5.4 3.3 H6.6 V6.9 H5.4 Z M5.4 7.8 H6.6 V9 H5.4 Z\" fill=\"currentColor\" fill-rule=\"evenodd\"/>",
      "16": "<path d=\"M8 0.5 L15.5 8 L8 15.5 L0.5 8 Z M7.2 4.4 H8.8 V9.2 H7.2 Z M7.2 10.4 H8.8 V12 H7.2 Z\" fill=\"currentColor\" fill-rule=\"evenodd\"/>",
      "20": "<path d=\"M10 0.5 L19.5 10 L10 19.5 L0.5 10 Z M9 5.5 H11 V11.5 H9 Z M9 13 H11 V15 H9 Z\" fill=\"currentColor\" fill-rule=\"evenodd\"/>"
    }
  },
  "checking": {
    "family": "run",
    "label": "Checking",
    "role": "neutral",
    "sizes": {
      "12": "<rect x=\"0.88\" y=\"0.88\" width=\"10.25\" height=\"10.25\" rx=\"1.12\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.25\"/><path d=\"M4.05 4.8 H7.95 M4.05 7.2 H6.6\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.25\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
      "16": "<rect x=\"1.25\" y=\"1.25\" width=\"13.5\" height=\"13.5\" rx=\"1.5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\"/><path d=\"M5.4 6.4 H10.6 M5.4 9.6 H8.8\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
      "20": "<rect x=\"1.38\" y=\"1.38\" width=\"17.25\" height=\"17.25\" rx=\"1.88\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\"/><path d=\"M6.75 8 H13.25 M6.75 12 H11\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>"
    }
  },
  "running": {
    "family": "run",
    "label": "Running",
    "role": "neutral",
    "sizes": {
      "12": "<rect x=\"0.88\" y=\"0.88\" width=\"10.25\" height=\"10.25\" rx=\"1.12\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.25\"/><circle class=\"cs-pulse-ring\" cx=\"6\" cy=\"6\" r=\"2.55\" fill=\"none\" stroke-opacity=\"0.45\" stroke-width=\"1\" style=\"stroke:var(--cs-accent-live)\"/><circle cx=\"6\" cy=\"6\" r=\"1.27\" style=\"fill:var(--cs-accent-live)\"/>",
      "16": "<rect x=\"1.25\" y=\"1.25\" width=\"13.5\" height=\"13.5\" rx=\"1.5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\"/><circle class=\"cs-pulse-ring\" cx=\"8\" cy=\"8\" r=\"3.4\" fill=\"none\" stroke-opacity=\"0.45\" stroke-width=\"1\" style=\"stroke:var(--cs-accent-live)\"/><circle cx=\"8\" cy=\"8\" r=\"1.7\" style=\"fill:var(--cs-accent-live)\"/>",
      "20": "<rect x=\"1.38\" y=\"1.38\" width=\"17.25\" height=\"17.25\" rx=\"1.88\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\"/><circle class=\"cs-pulse-ring\" cx=\"10\" cy=\"10\" r=\"4.25\" fill=\"none\" stroke-opacity=\"0.45\" stroke-width=\"1.25\" style=\"stroke:var(--cs-accent-live)\"/><circle cx=\"10\" cy=\"10\" r=\"2.12\" style=\"fill:var(--cs-accent-live)\"/>"
    }
  },
  "waiting": {
    "family": "run",
    "label": "Waiting for review",
    "role": "attention",
    "sizes": {
      "12": "<rect x=\"0.88\" y=\"0.88\" width=\"10.25\" height=\"10.25\" rx=\"1.12\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.25\"/><path d=\"M0.88 0.88 H6 V11.12 H0.88 Z\" fill=\"currentColor\" fill-rule=\"evenodd\"/>",
      "16": "<rect x=\"1.25\" y=\"1.25\" width=\"13.5\" height=\"13.5\" rx=\"1.5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\"/><path d=\"M1.25 1.25 H8 V14.75 H1.25 Z\" fill=\"currentColor\" fill-rule=\"evenodd\"/>",
      "20": "<rect x=\"1.38\" y=\"1.38\" width=\"17.25\" height=\"17.25\" rx=\"1.88\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\"/><path d=\"M1.38 1.38 H10 V18.62 H1.38 Z\" fill=\"currentColor\" fill-rule=\"evenodd\"/>"
    }
  },
  "cancelled": {
    "family": "run",
    "label": "Cancelled",
    "role": "neutral",
    "sizes": {
      "12": "<rect x=\"0.88\" y=\"0.88\" width=\"10.25\" height=\"10.25\" rx=\"1.12\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.25\"/>",
      "16": "<rect x=\"1.25\" y=\"1.25\" width=\"13.5\" height=\"13.5\" rx=\"1.5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\"/>",
      "20": "<rect x=\"1.38\" y=\"1.38\" width=\"17.25\" height=\"17.25\" rx=\"1.88\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\"/>"
    }
  },
  "completed": {
    "family": "run",
    "label": "Completed",
    "role": "neutral",
    "sizes": {
      "12": "<path d=\"M0.25 0.25 H11.75 V11.75 H0.25 Z\" fill=\"currentColor\" fill-rule=\"evenodd\"/>",
      "16": "<path d=\"M0.5 0.5 H15.5 V15.5 H0.5 Z\" fill=\"currentColor\" fill-rule=\"evenodd\"/>",
      "20": "<path d=\"M0.5 0.5 H19.5 V19.5 H0.5 Z\" fill=\"currentColor\" fill-rule=\"evenodd\"/>"
    }
  },
  "completed-errors": {
    "family": "run",
    "label": "Completed with errors",
    "role": "fault",
    "sizes": {
      "12": "<path d=\"M0.25 0.25 H11.75 V11.75 H0.25 Z M6 3.3 L8.7 6 L6 8.7 L3.3 6 Z\" fill=\"currentColor\" fill-rule=\"evenodd\"/>",
      "16": "<path d=\"M0.5 0.5 H15.5 V15.5 H0.5 Z M8 4.4 L11.6 8 L8 11.6 L4.4 8 Z\" fill=\"currentColor\" fill-rule=\"evenodd\"/>",
      "20": "<path d=\"M0.5 0.5 H19.5 V19.5 H0.5 Z M10 5.5 L14.5 10 L10 14.5 L5.5 10 Z\" fill=\"currentColor\" fill-rule=\"evenodd\"/>"
    }
  },
  "stopped": {
    "family": "run",
    "label": "Stopped",
    "role": "fault",
    "sizes": {
      "12": "<rect x=\"0.88\" y=\"0.88\" width=\"10.25\" height=\"10.25\" rx=\"1.12\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.25\"/><path d=\"M4.28 4.28 L7.73 7.73 M7.73 4.28 L4.28 7.73\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.25\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
      "16": "<rect x=\"1.25\" y=\"1.25\" width=\"13.5\" height=\"13.5\" rx=\"1.5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\"/><path d=\"M5.7 5.7 L10.3 10.3 M10.3 5.7 L5.7 10.3\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
      "20": "<rect x=\"1.38\" y=\"1.38\" width=\"17.25\" height=\"17.25\" rx=\"1.88\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\"/><path d=\"M7.12 7.12 L12.88 12.88 M12.88 7.12 L7.12 12.88\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>"
    }
  },
  "couldnt-start": {
    "family": "run",
    "label": "Couldn't start",
    "role": "fault",
    "sizes": {
      "12": "<rect x=\"0.88\" y=\"0.88\" width=\"10.25\" height=\"10.25\" rx=\"1.12\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.25\"/><path d=\"M3.9 6 H8.1\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.25\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
      "16": "<rect x=\"1.25\" y=\"1.25\" width=\"13.5\" height=\"13.5\" rx=\"1.5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\"/><path d=\"M5.2 8 H10.8\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
      "20": "<rect x=\"1.38\" y=\"1.38\" width=\"17.25\" height=\"17.25\" rx=\"1.88\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\"/><path d=\"M6.5 10 H13.5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>"
    }
  }
} as const;

export type GlyphState = keyof typeof GLYPHS;
export type GlyphSize = 12 | 16 | 20;
