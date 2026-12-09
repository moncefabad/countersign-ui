# Receipt

A record of one request, to print or export as JSON, with a check of its fingerprints. A record, not legal proof.

A record of one request, to print or export as JSON: who signed, what they were shown, what the signature covers, and the whole timeline. A record, not legal proof.

## Install

```sh
npx shadcn@latest add @countersign/receipt
```

Brings: button, countersign-stroke, glyph, review-permission, review-receipt, tokens, utils.

```tsx
import { Receipt } from "@/components/ui/receipt";
```

## Props

| Prop | Type | Default | Figma property |
|---|---|---|---|
| `receipt` | `Receipt (from receiptOf())` | required | content |
| `verify` | `(receipt) => Promise<ReceiptCheck>` | verifyReceipt | — |
| `formatDate, formatTime` | `(iso) => string` | UTC | — |
| `fileName` | `string` | receipt-<id>.json | — |
| `hideActions` | `boolean` | false | layout=print hides them |
| `titleAs` | `h1 \| h2` | h2 | — |

## States

screen, print (one A4 page, black on white)

## Accessibility

- role: article labelled by its title
- print: black on white, the glyphs keep their meaning by shape
- the check result is announced politely

## Do

- Make it with receiptOf(review, { now, permission }).
- Check it on your server with verifyReceipt(json, { review }) to compare names and times too.
- Treat the JSON like the request itself: it contains its input.

## Don't

- Don't call it proof, or say it shows who signed.
- Don't add a receipt page: it's a view, a print style and an export.

## Copy

- "This is a record, not legal proof."
- "Consistent with itself. Not checked against your records." when only the file was checked; "Matches the version that was signed" only when checked against your store; "Doesn't match", with what doesn't.
- "It detects changes, not who signed."

Figma: Receipt (144:1786, 2 variants).
