export type Vip = "no" | "yes" | "unknown";

export type Ticket = {
  id: string;
  acct: string;
  customer: string;
  vip: Vip;
  /** time of the CRM lookup that produced `vip` */
  checkedAt: string;
};

export const QUEUE = "Where is my order?";
export const ORIGINAL_REPLY = "Delayed shipment – new delivery date";
export const UNCHECKED_IDS = ["T-5512", "T-5530"];

const FIRST = ["Avery", "Jonas", "Priya", "Mateo", "Hana", "Liam", "Sofia", "Kenji", "Amara", "Noah", "Elena", "Tariq", "Maya", "Oskar", "Nia", "Felix", "Iris", "Ravi", "Clara", "Theo"];
const LAST = ["Lindqvist", "Okafor", "Brandt", "Moreau", "Nakamura", "Halvorsen", "Rossi", "Adeyemi", "Kowalski", "Petrov", "Duarte", "Singh", "Larsen", "Whitlock", "Barros", "Ito", "Vasquez", "Novak", "Fischer", "Hartley"];

export function buildTickets(): Ticket[] {
  const out: Ticket[] = [];
  for (let i = 0; i < 40; i++) {
    const id = `T-${5501 + i}`;
    const unchecked = UNCHECKED_IDS.includes(id);
    let acct = `ACC-${30100 + ((i * 373) % 900)}`;
    if (id === "T-5512") acct = "ACC-20417";
    if (id === "T-5530") acct = "ACC-20982";
    out.push({
      id,
      acct,
      customer: `${FIRST[i % 20]} ${LAST[(i * 7 + 3) % 20]}`,
      vip: unchecked ? "unknown" : "no",
      checkedAt: "10:18",
    });
  }
  return out;
}
