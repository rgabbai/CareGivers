export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { sheets, SHEET_ID, a1 } from "@/lib/googleSheets";

// Tab must exist and match exactly
const NOTES_TAB = "Notes";
// Columns (row 1): ID | ClientID | CaregiverID | Text | CreatedAt | UpdatedAt

export async function GET() {
  try {
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId: SHEET_ID,
      range: a1(NOTES_TAB, "A:Z"),
    });
    const rows = res.data.values ?? [];
    return NextResponse.json({ rows });
  } catch (e: any) {
    console.error("GET /notes:", e?.message || e);
    return NextResponse.json({ error: "read_failed", detail: e?.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const values = [[
      body.id,
      body.clientId,
      body.caregiverId,
      body.text ?? "",
      new Date().toISOString(),
      new Date().toISOString()
    ]];

    await sheets.spreadsheets.values.append({
      spreadsheetId: SHEET_ID,
      range: a1(NOTES_TAB, "A:Z"),
      valueInputOption: "RAW",
      insertDataOption: "INSERT_ROWS",
      requestBody: { values },
    });

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    console.error("POST /notes:", e?.message || e);
    return NextResponse.json({ error: "append_failed", detail: e?.message }, { status: 500 });
  }
}
