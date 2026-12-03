// All data on this screen is fictional.

export type Vip = "no" | "yes" | "unknown";

export type Ticket = {
  id: string;
  account: string;
  customer: string;
  order: string;
  item: string;
  vip: Vip;
};

const names = [
  "Ines Marlow", "Tomas Reyes", "Priya Nandakumar", "Colm Brennan", "Hana Sato",
  "Luca Ferrante", "Maya Okafor", "Jonas Lindqvist", "Ada Whitcombe", "Rafael Duarte",
  "Noor Haddad", "Sven Aldrich", "Camille Roux", "Dev Malhotra", "Greta Holm",
  "Idris Campbell", "Yuki Tanabe", "Ola Brzezinski", "Beatriz Calloway", "Felix Anders",
  "Mireille Stone", "Kofi Mensah", "Tilda Voss", "Arjun Rao", "Esme Fairchild",
  "Bruno Keller", "Sana Qureshi", "Oskar Dahl", "Lena Moretti", "Pavel Novak",
  "Rosa Delgado", "Henrik Voigt", "Amara Obi", "Callum Reid", "Zofia Wrona",
  "Mateo Silva", "Ingrid Paulsen", "Dara Quinn", "Leif Ostrom", "Wren Calder",
];

const items = [
  "Trail tent, 2-person", "Down sleeping bag, −5 °C", "Trekking poles, pair", "Rain shell, women's M",
  "Hydration pack, 12 L", "Headlamp, 400 lm", "Camp stove", "Merino base layer, L",
  "Hiking boots, size 43", "Dry bag, 20 L",
];

export const UNCHECKED_IDS = ["T-5512", "T-5530"];

export const tickets: Ticket[] = names.map((customer, i) => {
  const n = 5501 + i;
  const id = `T-${n}`;
  let account = `ACC-${20100 + ((i * 137) % 900)}`;
  let vip: Vip = "no";
  if (id === "T-5512") {
    account = "ACC-20417";
    vip = "unknown";
  }
  if (id === "T-5530") {
    account = "ACC-20982";
    vip = "unknown";
  }
  return {
    id,
    account,
    customer,
    order: `ORD-${48200 + ((i * 53) % 700)}`,
    item: items[i % items.length],
    vip,
  };
});

export const CANNED_REPLY =
  "Hi {first_name},\n\nA carrier delay this morning has pushed back order {order_id}. Your new delivery date is {new_delivery_date}. You don't need to do anything, and we'll email you if it changes.\n\nThe Ridgeline support team";

export const REPLY_NAME = "Delayed shipment – new delivery date";

/** What a retry of the CRM lookup returns (fictional). */
export const RETRY_RESULT: Record<string, Vip> = {
  "T-5512": "no",
  "T-5530": "yes",
};

export const RAW_LOOKUPS: Record<string, string> = {
  "T-5512": JSON.stringify(
    { tool: "crm.get_account", input: { account_id: "ACC-20417", ticket: "T-5512" }, started: "10:18", timeout_ms: 5000, error: "timeout", output: null },
    null,
    2,
  ),
  "T-5530": JSON.stringify(
    { tool: "crm.get_account", input: { account_id: "ACC-20982", ticket: "T-5530" }, started: "10:18", timeout_ms: 5000, error: "timeout", output: null },
    null,
    2,
  ),
};
