/** The built-in test data of the offboarding views, used only with VITE_DEMO=true. */
export interface Member {
  id: string;
  name: string;
  role: string;
  entry: string;
  summary: string;
}

export interface Leaver {
  id: string;
  exit: string;
  /** Index into STEPS of the step the person is on. */
  step: number;
}

export interface Contact {
  id: string;
  name: string;
  org: string;
  topic: string;
}

export const TODAY = "2026-12-09";

export const MEMBERS: Member[] = [
  {
    id: "hiro",
    name: "Hiro Tanaka",
    role: "Senior backend engineer",
    entry: "2021-03-01",
    summary:
      "Owns the settlement engine and the Nordbank reconciliation job. Most of the netting rules exist only in his head and in a handful of review comments. Usual first call when a payout is wrong.",
  },
  {
    id: "jonas",
    name: "Jonas Weiß",
    role: "Platform engineer",
    entry: "2022-09-12",
    summary:
      "Runs the deployment pipeline and the Kubernetes setup. Knows why the staging database is sized the way it is and who to ask at Finance for month-end freezes.",
  },
  {
    id: "mara",
    name: "Mara Lindqvist",
    role: "Backend engineer",
    entry: "2023-01-04",
    summary:
      "Works on the Paynova integration and webhooks. Good at retry and idempotency questions; pairs often with Lena on checkout.",
  },
  {
    id: "pia",
    name: "Pia Schulz",
    role: "Product manager, payments",
    entry: "2020-06-15",
    summary:
      "Sets the payments roadmap and is the contact for Kaufhaus Nord. Holds the history behind most scope decisions.",
  },
  {
    id: "lena",
    name: "Lena Fuchs",
    role: "Frontend engineer",
    entry: "2024-05-02",
    summary:
      "Builds the checkout UI and the merchant dashboard. Knows the design-token set and the accessibility audit findings.",
  },
  {
    id: "omar",
    name: "Omar Haddad",
    role: "QA engineer",
    entry: "2023-10-09",
    summary:
      "Owns the end-to-end suite and the release checklist. Knows which flaky tests are really race conditions.",
  },
  {
    id: "felix",
    name: "Felix Krause",
    role: "Backend engineer, FX",
    entry: "2019-02-03",
    summary:
      "Built the currency conversion service. Handed over before leaving; the FX rounding rules are now documented.",
  },
];

export const CONTACTS: Contact[] = [
  { id: "bank", name: "Nordbank", org: "A. Becker", topic: "Reconciliation" },
  { id: "paynova", name: "Paynova", org: "K. Moreau", topic: "Partner support" },
  { id: "kaufhaus", name: "Kaufhaus Nord", org: "T. Brandt", topic: "Contract owner" },
  { id: "finance", name: "Finance", org: "M. Lindqvist", topic: "Month-end close" },
];

export const EDGES: [string, string][] = [
  ["hiro", "jonas"],
  ["hiro", "mara"],
  ["hiro", "pia"],
  ["hiro", "bank"],
  ["hiro", "paynova"],
  ["mara", "paynova"],
  ["mara", "lena"],
  ["mara", "omar"],
  ["lena", "omar"],
  ["jonas", "omar"],
  ["jonas", "finance"],
  ["pia", "kaufhaus"],
];

/** How much knowledge two nodes share, 1 (light) to 3 (heavy); an edge missing here counts as 1. */
export const EDGE_STRENGTH: Record<string, number> = {
  "hiro|jonas": 3,
  "hiro|mara": 3,
  "hiro|pia": 2,
  "hiro|bank": 3,
  "hiro|paynova": 2,
  "mara|paynova": 2,
  "mara|lena": 3,
  "mara|omar": 1,
  "lena|omar": 2,
  "jonas|omar": 1,
  "jonas|finance": 2,
  "pia|kaufhaus": 3,
};

export const INITIAL_LEAVING: Leaver[] = [
  { id: "hiro", exit: "2026-12-31", step: 2 },
  { id: "jonas", exit: "2027-02-15", step: 1 },
  { id: "felix", exit: "2026-09-30", step: 3 },
];

export const memberById = (id: string): Member | undefined => MEMBERS.find((m) => m.id === id);

export function daysUntil(date: string): number {
  return Math.round((Date.parse(date) - Date.parse(TODAY)) / 86_400_000);
}
