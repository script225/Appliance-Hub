// ── ApplianceHub mock data ────────────────────────────────────────────

export const MOCK_CREDENTIALS = {
  email: "demo@appliancehub.com",
  password: "demo123",
};

export const MOCK_USER = {
  name: "Samsung Electronics",
  email: "demo@appliancehub.com",
  initials: "SE",
  plan: "Growth",
};

// ── Types ─────────────────────────────────────────────────────────────

export type ApplianceStatus = "active" | "training" | "draft";
export type ClaimStatus = "open" | "pending" | "resolved";
export type ActivityType = "claim" | "scan" | "resolve" | "upload";

export interface ApplianceDoc {
  id: string;
  name: string;
  size: string;
  type: "Manual" | "Warranty" | "Parts Catalog" | "Error Codes" | "Service Guide";
  uploadedAt: string;
}

export interface Appliance {
  id: string;
  name: string;
  model: string;
  sku: string;
  category: string;
  status: ApplianceStatus;
  claims: number;
  scans: number;
  color: string;
  addedAt: string;
  botName: string;
  botWelcome: string;
  documents: ApplianceDoc[];
}

export interface Claim {
  id: string;
  applianceId: string;
  customer: string;
  issue: string;
  status: ClaimStatus;
  filedAt: string;
  resolvedAt?: string;
}

export interface Activity {
  id: string;
  type: ActivityType;
  text: string;
  sub: string;
  time: string;
}

// ── Appliances ────────────────────────────────────────────────────────

export const APPLIANCES: Appliance[] = [
  {
    id: "1",
    name: "RF28 French Door Refrigerator",
    model: "RF28R7351SR",
    sku: "SAM-RF28-001",
    category: "Refrigerator",
    status: "active",
    claims: 24,
    scans: 312,
    color: "#4F46E5",
    addedAt: "Jan 12, 2025",
    botName: "Samsung Fridge Support",
    botWelcome: "Hi! I'm your Samsung RF28 assistant. I can help with warranty claims, troubleshooting and spare parts.",
    documents: [
      { id: "d1", name: "RF28_User_Manual.pdf", size: "4.2 MB", type: "Manual", uploadedAt: "Jan 12, 2025" },
      { id: "d2", name: "Warranty_T&C_2025.pdf", size: "1.8 MB", type: "Warranty", uploadedAt: "Jan 12, 2025" },
      { id: "d3", name: "SparePartsV3.pdf", size: "2.1 MB", type: "Parts Catalog", uploadedAt: "Feb 3, 2025" },
    ],
  },
  {
    id: "2",
    name: "WF45T Front Load Washer",
    model: "WF45T6000AW",
    sku: "SAM-WF45-002",
    category: "Washing Machine",
    status: "active",
    claims: 11,
    scans: 187,
    color: "#0891B2",
    addedAt: "Jan 20, 2025",
    botName: "Samsung Washer Support",
    botWelcome: "Hello! I can help with your Samsung WF45T — warranty, error codes and replacement parts.",
    documents: [
      { id: "d4", name: "WF45T_Manual.pdf", size: "3.6 MB", type: "Manual", uploadedAt: "Jan 20, 2025" },
      { id: "d5", name: "Warranty_WF45.pdf", size: "1.2 MB", type: "Warranty", uploadedAt: "Jan 20, 2025" },
    ],
  },
  {
    id: "3",
    name: "75\" QLED TV QN75Q80C",
    model: "QN75Q80CAFXZA",
    sku: "SAM-TV75-003",
    category: "Television",
    status: "training",
    claims: 0,
    scans: 0,
    color: "#7C3AED",
    addedAt: "Apr 28, 2025",
    botName: "Samsung TV Support",
    botWelcome: "Hi! Your Samsung QLED TV assistant is almost ready. Check back shortly!",
    documents: [
      { id: "d6", name: "QN75Q80C_Manual.pdf", size: "5.8 MB", type: "Manual", uploadedAt: "Apr 28, 2025" },
    ],
  },
  {
    id: "4",
    name: "NE63A6751 Wall Oven",
    model: "NE63A6751SS",
    sku: "SAM-NE63-004",
    category: "Oven",
    status: "active",
    claims: 8,
    scans: 94,
    color: "#059669",
    addedAt: "Feb 14, 2025",
    botName: "Samsung Oven Support",
    botWelcome: "Hi! Your Samsung wall oven assistant is here. Ask me anything about installation, error codes or spare parts.",
    documents: [
      { id: "d7", name: "NE63A_Manual.pdf", size: "4.1 MB", type: "Manual", uploadedAt: "Feb 14, 2025" },
      { id: "d8", name: "Warranty_Oven.pdf", size: "1.5 MB", type: "Warranty", uploadedAt: "Feb 14, 2025" },
      { id: "d9", name: "Oven_ErrorCodes.pdf", size: "0.8 MB", type: "Error Codes", uploadedAt: "Mar 1, 2025" },
      { id: "d10", name: "OvenParts_2025.pdf", size: "2.4 MB", type: "Parts Catalog", uploadedAt: "Mar 1, 2025" },
    ],
  },
];

// ── Claims ─────────────────────────────────────────────────────────────

export const CLAIMS: Claim[] = [
  { id: "WR-9182", applianceId: "1", customer: "James M.", issue: "Ice maker not working", status: "resolved", filedAt: "Apr 28, 2025", resolvedAt: "Apr 29, 2025" },
  { id: "WR-9181", applianceId: "1", customer: "Sara K.", issue: "Water dispenser leaking", status: "resolved", filedAt: "Apr 25, 2025", resolvedAt: "Apr 26, 2025" },
  { id: "WR-9180", applianceId: "2", customer: "Michael T.", issue: "Door seal damaged", status: "open", filedAt: "May 1, 2025" },
  { id: "WR-9179", applianceId: "4", customer: "Priya S.", issue: "Temperature inconsistent", status: "pending", filedAt: "Apr 30, 2025" },
  { id: "WR-9178", applianceId: "1", customer: "David L.", issue: "Compressor noise", status: "resolved", filedAt: "Apr 22, 2025", resolvedAt: "Apr 24, 2025" },
  { id: "WR-9177", applianceId: "4", customer: "Lisa W.", issue: "Control panel unresponsive", status: "resolved", filedAt: "Apr 20, 2025", resolvedAt: "Apr 21, 2025" },
  { id: "WR-9176", applianceId: "2", customer: "Robert J.", issue: "Drum not spinning", status: "resolved", filedAt: "Apr 18, 2025", resolvedAt: "Apr 19, 2025" },
  { id: "WR-9175", applianceId: "1", customer: "Anna B.", issue: "Freezer overcooling", status: "open", filedAt: "May 2, 2025" },
  { id: "WR-9174", applianceId: "4", customer: "Chen W.", issue: "Burner ignition failure", status: "pending", filedAt: "Apr 29, 2025" },
  { id: "WR-9173", applianceId: "2", customer: "Sophie L.", issue: "Vibration on spin cycle", status: "resolved", filedAt: "Apr 15, 2025", resolvedAt: "Apr 16, 2025" },
];

// ── Activity feed ──────────────────────────────────────────────────────

export const ACTIVITY: Activity[] = [
  { id: "a1", type: "claim",   text: "New warranty claim filed",   sub: "RF28 Refrigerator",  time: "2 min ago" },
  { id: "a2", type: "scan",    text: "QR code scanned",            sub: "WF45T Washer",        time: "8 min ago" },
  { id: "a3", type: "resolve", text: "Claim #WR-9181 resolved",    sub: "RF28 Refrigerator",  time: "14 min ago" },
  { id: "a4", type: "scan",    text: "QR code scanned",            sub: "NE63A Wall Oven",     time: "21 min ago" },
  { id: "a5", type: "upload",  text: "PDF uploaded & indexed",     sub: "75\" QLED TV",        time: "1 hr ago" },
  { id: "a6", type: "claim",   text: "New warranty claim filed",   sub: "NE63A Wall Oven",     time: "2 hr ago" },
  { id: "a7", type: "scan",    text: "QR code scanned",            sub: "RF28 Refrigerator",  time: "3 hr ago" },
  { id: "a8", type: "resolve", text: "Claim #WR-9176 resolved",    sub: "WF45T Washer",        time: "5 hr ago" },
];
