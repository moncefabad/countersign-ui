export type Crm = "not-vip" | "vip" | "unknown";
export type Ticket = { id: string; account: string; customer: string; order: string; item: string; crm: Crm };

const NAMES = [
  "Maren Holt", "Joaquin Reyes", "Ines Varga", "Tobias Lindqvist", "Amara Okafor", "Ravi Menon", "Elodie Fraser", "Callum Brandt",
  "Sana Qureshi", "Dmitri Volkov", "Hana Ito", "Lucas Ferreira", "Noor Haddad", "Petra Novak", "Wes Calloway", "Yara Santos",
  "Owen Pritchard", "Mei Lin Zhao", "Felix Aaberg", "Gwen Abara", "Ibrahim Sule", "Jules Marchetti", "Kaia Moana", "Leif Ostrom",
  "Marta Kowal", "Nico Bellini", "Odette Roux", "Pablo Iglesias", "Quinn Maddox", "Rosa Delgado", "Sven Dahl", "Tamsin Reid",
  "Uma Chandra", "Viggo Berg", "Willa Prescott", "Xavi Torres", "Yusuf Demir", "Zoe Whitaker", "Anders Nyberg", "Bea Castellan",
];
const ITEMS = [
  "Alpine 55 L pack", "Trailhead 2-person tent", "Summit −7 °C sleeping bag", "Ridgeline trekking poles", "Cascade rain shell",
  "Basecamp stove kit", "Merino base layer set", "Glacier headlamp", "Ultralight bivy", "Switchback hiking boots",
];

const ACCOUNTS: Record<number, string> = { 12: "ACC-20417", 30: "ACC-20982" };

export const TICKETS: Ticket[] = NAMES.map((customer, i) => {
  const n = i + 1;
  return {
    id: `T-${5500 + n}`,
    account: ACCOUNTS[n] ?? `ACC-${20100 + ((n * 137) % 800)}`,
    customer,
    order: `#${48200 + n * 7}`,
    item: ITEMS[i % ITEMS.length],
    crm: n === 12 || n === 30 ? "unknown" : "not-vip",
  };
});

export const MACRO_NAME = "Delayed shipment – new delivery date";
export const MACRO_BODY =
  "Hi {first_name},\n\nA carrier delay this morning has pushed back order {order_number} ({item}). Your new estimated delivery date is {new_delivery_date}. You don't need to do anything; we'll email again if it changes.\n\nRidgeline Outfitters Support";
