# Load Run Failures

Short extracts of Playwright's `error-context.md` for the failures reproduced in the 2026-12-03 load runs (see the Progress Log: root cause of the Step 5b axe failures). Only the test name and the error details are kept; traces and failure screenshots aren't committed. The original 6 Step 5b axe failures have no evidence here: their output was lost because the logs were filtered.

## test-results-load2 · demos.spec.ts >> trading demo >> banner → problems → rejected step → pre-flight fix → live run, keyboard only

```
```
Error: axe violations on live run:
live run · color-contrast (serious): .animate-\[cs-row-arrive_var\(--cs-motion-duration-stream\)_var\(--cs-motion-easing-enter\)_both\,cs-wash-out_960ms_linear_var\(--cs-motion-duration-stream\)_both\] > .pb-cs-3.gap-cs-0-5.min-w-0 > .text-status-positive-fg.text-label-s, .animate-\[cs-row-arrive_var\(--cs-motion-duration-stream\)_var\(--cs-motion-easing-enter\)_both\,cs-wash-out_960ms_linear_var\(--cs-motion-duration-stream\)_both\] > .pb-cs-3.gap-cs-0-5.min-w-0 > .text-body-s.text-text-secondary, .animate-\[cs-row-arrive_var\(--cs-motion-duration-stream\)_var\(--cs-motion-easing-enter\)_both\,cs-wash-out_960ms_linear_var\(--cs-motion-duration-stream\)_both\] > .pb-cs-3.gap-cs-0-5.min-w-0 > .text-text-tertiary.text-data-xs.font-mono, .animate-\[cs-row-arrive_var\(--cs-motion-duration-stream\)_var\(--cs-motion-easing-enter\)_both\,cs-wash-out_960ms_linear_var\(--cs-motion-duration-stream\)_both\] > .text-data-xs.font-mono.text-text-secondary

expect(received).toEqual(expected) // deep equality

- Expected  - 1
+ Received  + 3

- Array []
+ Array [
+   "live run · color-contrast (serious): .animate-\\[cs-row-arrive_var\\(--cs-motion-duration-st
```

## test-results-load2 · keyboard.spec.ts >> keyboard >> controls in the examples are at least 24 × 24 px

```
```
Test timeout of 30000ms exceeded.
```

```
Error: page.waitForLoadState: Test timeout of 30000ms exceeded.
```
```

## test-results-load2 · keyboard.spec.ts >> keyboard >> controls in the examples are at least 24 × 24 px

```
```
Test timeout of 30000ms exceeded.
```

```
Error: page.waitForLoadState: Test timeout of 30000ms exceeded.
```
```

## test-results-load2 · keyboard.spec.ts >> keyboard >> controls in the examples are at least 24 × 24 px

```
```
Test timeout of 30000ms exceeded.
```

```
Error: page.waitForLoadState: Test timeout of 30000ms exceeded.
```
```

## test-results-load2 · keyboard.spec.ts >> keyboard >> controls in the examples are at least 24 × 24 px

```
```
Test timeout of 30000ms exceeded.
```

```
Error: page.waitForLoadState: Test timeout of 30000ms exceeded.
```
```

## test-results-load3 · demos.spec.ts >> copilot demo >> approve with the keyboard: countdown, countersign, audit line, executed

```
```
Error: clock.pauseAt: Error: Cannot fast-forward to the past
    at ClockController._innerFastForwardTo (eval at evaluate (:370:30), <anonymous>:206:13)
    at ClockController.pauseAt (eval at evaluate (:370:30), <anonymous>:132:16)
    at async <anonymous>:381:23
```
```

## test-results-load3 · demos.spec.ts >> trading demo · reduced motion >> banner → problems → rejected step → pre-flight fix → live run, keyboard only · reduced motion

```
```
Error: clock.pauseAt: Error: Cannot fast-forward to the past
    at ClockController._innerFastForwardTo (eval at evaluate (:370:30), <anonymous>:206:13)
    at ClockController.pauseAt (eval at evaluate (:370:30), <anonymous>:132:16)
    at async <anonymous>:381:23
```
```
