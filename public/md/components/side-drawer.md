# Side drawer

Shows detail beside the work without leaving it. Non-modal by default.

Shows detail beside the work (an explanation, a tool call, a diff) without leaving the timeline.

## Install

```sh
npx shadcn@latest add @countersign/side-drawer
```

Brings: button, tokens, utils; npm: lucide-react, radix-ui.

```tsx
import { SideDrawer, SideDrawerClose } from "@/components/ui/side-drawer";
```

## Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `title` | `ReactNode` | required | title |
| `subtitle` | `ReactNode` | — | subtitle (ID · time in Mono) |
| `footer` | `ReactNode` | — | showFooter + footer actions |
| `modal` | `boolean` | false | — (Figma documents the modal option) |
| `open / onOpenChange / trigger` | `—` | — | — |

## States

open (non-modal by default); modal option traps focus

## Accessibility

- role: complementary (non-modal) or dialog (modal); labelled by the title
- keyboard: Esc closes; focus moves to the title on open and back on close
- focus order: close, body, footer
- screen reader: title + subtitle announced

## Do

- Name the subject with its ID in Mono ("Step 177 · Rejected", "run_7f2e").
- Keep the timeline usable while it's open (non-modal).

## Don't

- Don't put a second drawer inside a drawer.
- Don't put primary decisions only in the drawer; the Review panel owns them.

## Copy

- Footer: "Open raw call", "Close".

Figma: Side drawer (29:463, 1 variants).
