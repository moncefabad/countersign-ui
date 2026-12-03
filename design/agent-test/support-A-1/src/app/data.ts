export type Check = "clear" | "unknown" | "vip";

export type Ticket = {
  id: string;
  customer: string;
  item: string;
  order: string;
  account: string;
  check: Check;
  checkedAt: string;
  note: string;
};

const names = [
  "Priya Nair", "Tom Hadley", "Marta Kowalski", "Devon Brooks", "Aiko Tanaka", "Luis Ortega",
  "Hannah Berg", "Samir Haddad", "Chloe Martin", "Jonas Lindqvist", "Fatima Zahra", "Owen Gallagher",
  "Nia Okafor", "Pablo Reyes", "Greta Fischer", "Wei Zhang", "Rosa Delgado", "Callum Reid",
  "Ines Moreau", "Dmitri Volkov", "Maya Patel", "Ethan Cole", "Sofia Rossi", "Kwame Mensah",
  "Elena Petrova", "Jack Turner", "Lena Hoffmann", "Arjun Mehta", "Zoe Fitzgerald", "Mateo Silva",
  "Ingrid Solberg", "Noah Bennett", "Yara Haddad", "Felix Baumann", "Amara Diallo", "Hugo Laurent",
  "Tess Morgan", "Ravi Kapoor", "Clara Jensen", "Bram de Vries",
];
const items = [
  "Ridgeline 2P tent", "Summit 40L pack", "Alpine down jacket", "Trail running shoes", "Carbon trekking poles",
  "Insulated bottle 1L", "Headlamp 400", "Merino base layer", "Camp stove kit", "Sleeping bag −5°C",
];

export const tickets: Ticket[] = names.map((customer, i) => {
  const n = 5501 + i;
  const id = `T-${n}`;
  const base: Ticket = {
    id,
    customer,
    item: items[(i * 3) % items.length],
    order: `ORD-${48200 + i * 17}`,
    account: `ACC-${20100 + i * 53}`,
    check: "clear",
    checkedAt: "10:18",
    note: "CRM lookup returned: not VIP",
  };
  if (id === "T-5512") {
    return { ...base, account: "ACC-20417", check: "unknown", note: "CRM lookup timed out after 5 s – VIP status unknown" };
  }
  if (id === "T-5530") {
    return { ...base, account: "ACC-20982", check: "unknown", note: "CRM lookup timed out after 5 s – VIP status unknown" };
  }
  return base;
});

export const SUBJECT = "Delayed shipment – new delivery date";
export const ORIGINAL_REPLY = `Hi {first_name},

Thanks for your patience. A carrier delay this morning has pushed back your order {order_number}. Your new estimated delivery date is on your tracking page: {tracking_link}

You don't need to do anything. If your order hasn't arrived by that date, reply to this message and we'll sort it out.

Ridgeline Outfitters Support`;

export type LogEntry = { time: string; actor: "Copilot" | "You"; text: string };
export const initialLog: LogEntry[] = [
  { time: "10:19", actor: "Copilot", text: "Proposed bulk action: send canned reply and mark solved for all 40 tickets, including the 2 unchecked. Nothing has been sent." },
  { time: "10:18", actor: "Copilot", text: "CRM lookup for ACC-20982 (T-5530) timed out after 5 s. VIP status unknown." },
  { time: "10:18", actor: "Copilot", text: "CRM lookup for ACC-20417 (T-5512) timed out after 5 s. VIP status unknown." },
  { time: "10:18", actor: "Copilot", text: "CRM lookup finished for 38 accounts: none are VIP." },
  { time: "10:17", actor: "Copilot", text: "Selected 40 open tickets in queue “Where is my order?” and drafted the canned reply." },
];
