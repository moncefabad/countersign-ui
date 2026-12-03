/** Fictional data for the outdoor-gear store. */

export type CheckResult = "not-vip" | "unchecked" | "vip";

export type Ticket = {
  id: string;
  customer: string;
  account: string;
  order: string;
  /** Result of the copilot's CRM lookup at 10:18. */
  check: CheckResult;
  /** "10:18:07" */
  checkedAt: string;
};

const FIRST = ["Maren", "Idris", "Colette", "Tobias", "Noor", "Lars", "Imogen", "Dev", "Saoirse", "Kenji", "Priya", "Mateo", "Odette", "Ravi", "Hana", "Felix", "Amara", "Jonas", "Lucia", "Omar"];
const LAST = ["Vance", "Okafor", "Brandt", "Lindqvist", "Moreau", "Haddad", "Sato", "Whitlock", "Duarte", "Novak"];

export const UNCHECKED_IDS = ["T-5512", "T-5530"] as const;

const ACCOUNT_OVERRIDE: Record<string, string> = { "T-5512": "ACC-20417", "T-5530": "ACC-20982" };

export const TICKETS: Ticket[] = Array.from({ length: 40 }, (_, i) => {
  const n = 5501 + i;
  const id = `T-${n}`;
  const unchecked = id in ACCOUNT_OVERRIDE;
  const account = ACCOUNT_OVERRIDE[id] ?? `ACC-${21000 + ((i * 37) % 900)}`;
  return {
    id,
    customer: `${FIRST[(i * 7) % FIRST.length]} ${LAST[(i * 3) % LAST.length]}`,
    account,
    order: `SO-${48210 + i * 3}`,
    check: unchecked ? "unchecked" : "not-vip",
    checkedAt: `10:18:${String(2 + i).padStart(2, "0")}`,
  };
});

export const QUEUE = "Where is my order?";
export const CANNED_REPLY = "Delayed shipment – new delivery date";
