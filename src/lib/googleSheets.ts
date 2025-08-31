// src/lib/googleSheets.ts
import { google } from "googleapis";

// --- Load env vars (keep your current names) ---
export const SHEET_ID: string = process.env.GOOGLE_SHEETS_SPREADSHEET_ID as string;
const clientEmail = process.env.GOOGLE_CLIENT_EMAIL as string;
const privateKey  = (process.env.GOOGLE_PRIVATE_KEY || "").replace(/\\n/g, "\n");

// Quick debug (prints once on first import)
console.log("ENV DEBUG", {
  clientEmail,
  hasKey: Boolean(privateKey),
  sheetId: SHEET_ID,
});

// Guard against missing vars (clear error early)
if (!SHEET_ID || !clientEmail || !privateKey) {
  throw new Error("Missing required Google Sheets env vars.");
}

// --- Auth + client ---
const auth = new google.auth.JWT({
  email: clientEmail,
  key: privateKey,
  scopes: ["https://www.googleapis.com/auth/spreadsheets"],
});

export const sheets = google.sheets({ version: "v4", auth });

// --- Helper: safe A1 ranges (quotes tab names with spaces/RTL) ---
export function a1(tab: string, range = "A:Z") {
  const needsQuotes = /[^\w]/u.test(tab); // spaces, punctuation, RTL marks, etc.
  const safe = needsQuotes ? `'${tab}'` : tab;
  return `${safe}!${range}`;
}
