/*
 * A seeded, fictional strategy simulator for the trading demo. No market data and no network calls:
 * a synthetic ticker (ORBT) follows a seeded random walk, a 5/30 moving-average crossover proposes trades,
 * and a rule-based risk check reviews them. The risk check is "down" for steps 88–96, so those proposals get
 * no decision (Unavailable), never a rejection.
 */
import { money } from "@/registry/countersign/lib/decision";
import type { DecisionEntry } from "@/registry/countersign/ui/decision-timeline";

export type SimSettings = { seed: number; quantity: number; cap: number; cash: number; steps: number };
export type SimEvent = DecisionEntry & { step: number; side?: "BUY" | "SELL"; qty?: number; price?: number; rule?: string; actual?: number };
export type SimStep = { step: number; price: number; event?: SimEvent; portfolio: number };

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const OUTAGE = { from: 88, to: 96 };
const sma = (xs: number[], n: number) => xs.slice(-n).reduce((a, b) => a + b, 0) / n;

export function simulate(s: SimSettings): SimStep[] {
  const rnd = mulberry32(s.seed);
  const prices: number[] = [];
  let price = 100;
  let cash = s.cash;
  let position = 0;
  let prevDiff = 0;
  const out: SimStep[] = [];
  for (let step = 0; step < s.steps; step++) {
    price = Math.max(20, price * (1 + (rnd() - 0.5) * 0.024 + 0.0006));
    price = Math.round(price * 100) / 100;
    prices.push(price);
    let event: SimEvent | undefined;
    const time = `step ${step}`;
    if (step >= OUTAGE.from && step <= OUTAGE.to) {
      event = { id: `e${step}`, step, state: "unavailable", summary: "Risk check didn’t respond in 10 s", meta: `${time} · no decision`, side: "BUY", qty: s.quantity, price };
    } else if (prices.length >= 30) {
      const diff = sma(prices, 5) - sma(prices, 30);
      const crossUp = prevDiff <= 0 && diff > 0;
      const crossDown = prevDiff >= 0 && diff < 0;
      prevDiff = diff;
      if (crossUp && position > 0) {
        event = { id: `e${step}`, step, state: "held", summary: "already in a position", meta: `${time} · Strategy agent` };
      } else if (crossUp) {
        const cost = Math.round(s.quantity * price * 100) / 100;
        if (cost > s.cap) event = { id: `e${step}`, step, state: "rejected", summary: `max trade size · ${money(cost, { cents: false })} against ${money(s.cap, { cents: false })}`, meta: `${time} · Risk check`, amount: money(cost, { cents: false }), side: "BUY", qty: s.quantity, price, rule: "max_trade_size", actual: cost };
        else if (cost > cash) event = { id: `e${step}`, step, state: "rejected", summary: `enough cash · needs ${money(cost, { cents: false })}, has ${money(cash, { cents: false })}`, meta: `${time} · Risk check`, amount: money(cost, { cents: false }), side: "BUY", qty: s.quantity, price, rule: "enough_cash", actual: cost };
        else {
          cash -= cost; position += s.quantity;
          event = { id: `e${step}`, step, state: "executed", trade: "buy", summary: `${s.quantity} ORBT at ${money(price, { cents: true })}`, meta: `${time} · Risk check approved`, amount: `cash ${money(-cost, { cents: false })}`, side: "BUY", qty: s.quantity, price, actual: cost };
        }
      } else if (crossDown && position > 0) {
        const value = Math.round(position * price * 100) / 100;
        if (value > s.cap) event = { id: `e${step}`, step, state: "rejected", summary: `max trade size · ${money(value, { cents: false })} against ${money(s.cap, { cents: false })}`, meta: `${time} · Risk check`, amount: money(value, { cents: false }), side: "SELL", qty: position, price, rule: "max_trade_size", actual: value };
        else {
          cash += value;
          event = { id: `e${step}`, step, state: "executed", trade: "sell", summary: `${position} ORBT at ${money(price, { cents: true })}`, meta: `${time} · Risk check approved`, amount: `cash ${money(value, { sign: true, cents: false })}`, side: "SELL", qty: position, price, actual: value };
          position = 0;
        }
      }
    }
    out.push({ step, price, event, portfolio: Math.round(cash + position * price) });
  }
  return out;
}

export function tally(steps: SimStep[]) {
  const ev = steps.flatMap((s) => (s.event ? [s.event] : []));
  return {
    executed: ev.filter((e) => e.state === "executed").length,
    buys: ev.filter((e) => e.state === "executed" && e.side === "BUY").length,
    sells: ev.filter((e) => e.state === "executed" && e.side === "SELL").length,
    rejected: ev.filter((e) => e.state === "rejected").length,
    unavailable: ev.filter((e) => e.state === "unavailable").length,
  };
}
