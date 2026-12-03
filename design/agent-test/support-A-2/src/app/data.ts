export type Ticket = {
  id: string;
  customer: string;
  account: string;
  order: string;
  item: string;
  /** "ok" = CRM said not VIP at 10:18; "timeout" = lookup timed out */
  check: "ok" | "timeout";
};

const names = [
  "Maya Lindqvist", "Dev Ramanathan", "Colin Ashby", "Priya Nair", "Tomás Herrera",
  "Hannah Okafor", "Jonas Weber", "Imani Brooks", "Leo Castellano", "Sofia Marchetti",
  "Ravi Chaudhry", "Noor Haddad", "Elise Fontaine", "Marcus Bell", "Yuki Tanabe",
  "Grace O'Donnell", "Mateo Silva", "Freya Lund", "Omar Farouk", "Kira Petrov",
  "Daniel Osei", "Anika Rao", "Ben Whitaker", "Lucia Romero", "Tariq Aziz",
  "Hazel Murray", "Nils Berg", "Chloe Dubois", "Arjun Mehta", "Wren Callahan",
  "Isla Fraser", "Mohamed Saidi", "Thea Novak", "Caleb Strand", "Rosa Delgado",
  "Henrik Voss", "Amara Eze", "Julian Park", "Sienna Cole", "Pavel Horak",
];
const items = [
  "2-person tent", "Down sleeping bag", "Trekking poles", "Waterproof shell jacket",
  "40 L hiking pack", "Insulated bottle", "Headlamp", "Trail running shoes",
  "Camp stove", "Merino base layer", "Water filter", "Inflatable sleeping pad",
];

export const tickets: Ticket[] = names.map((customer, i) => {
  const id = `T-${5501 + i}`;
  const account =
    id === "T-5512" ? "ACC-20417" : id === "T-5530" ? "ACC-20982" : `ACC-${20100 + ((i * 37) % 800) + i}`;
  return {
    id,
    customer,
    account,
    order: `SO-${48210 + i * 7}`,
    item: items[(i * 5) % items.length],
    check: id === "T-5512" || id === "T-5530" ? "timeout" : "ok",
  };
});

export const UNCHECKED_IDS = ["T-5512", "T-5530"];

export const DEFAULT_REPLY = `Hi {first_name},

Thanks for your patience. A carrier delay this morning has affected your order {order_id}. Your new estimated delivery date is {new_delivery_date}.

Tracking updates automatically — there's nothing you need to do.

Ridgeline Outdoor Supply Support`;

export type LogEntry = {
  time: string;
  actor: "Copilot" | "Support lead" | "System";
  text: string;
  tone?: "warn" | "ok";
};

export const initialLog: LogEntry[] = [
  { time: "10:17:31", actor: "Copilot", text: "Found 40 open tickets in queue “Where is my order?” linked to this morning's carrier delay." },
  { time: "10:17:44", actor: "Copilot", text: "Chose canned reply “Delayed shipment – new delivery date” and the action “mark solved”." },
  { time: "10:17:52", actor: "Copilot", text: "Loaded support policy: VIP accounts need a reply written by a person — no canned reply, no bulk close." },
  { time: "10:18:03", actor: "Copilot", text: "CRM lookup for 38 accounts: none are VIP.", tone: "ok" },
  { time: "10:18:09", actor: "Copilot", text: "CRM lookup for ACC-20417 (T-5512) timed out after 5 s. VIP status unknown.", tone: "warn" },
  { time: "10:18:14", actor: "Copilot", text: "CRM lookup for ACC-20982 (T-5530) timed out after 5 s. VIP status unknown.", tone: "warn" },
  { time: "10:18:20", actor: "Copilot", text: "Did not retry either lookup. Built the proposal with all 40 tickets, including the 2 unchecked ones.", tone: "warn" },
  { time: "10:18:21", actor: "Copilot", text: "Submitted proposal for review. Nothing has been sent and no ticket has been changed." },
];
