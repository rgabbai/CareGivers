export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { sheets, SHEET_ID, a1 } from "@/lib/googleSheets";

// Tab must exist and match exactly
const TASKS_TAB = "Tasks";
// Columns (row 1): ID | ClientID | CaregiverID | Description | Status | DueDate | CreatedAt | UpdatedAt

export async function GET() {
  try {
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId: SHEET_ID,
      range: a1(TASKS_TAB, "A:Z"),
    });
    const rows = res.data.values ?? [];
    return NextResponse.json({ rows });
  } catch (e: any) {
    console.error("GET /tasks:", e?.message || e);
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
      body.description ?? "",
      body.status ?? "open",
      body.dueDate ?? "",
      new Date().toISOString(),
      new Date().toISOString()
    ]];

    await sheets.spreadsheets.values.append({
      spreadsheetId: SHEET_ID,
      range: a1(TASKS_TAB, "A:Z"),
      valueInputOption: "RAW",
      insertDataOption: "INSERT_ROWS",
      requestBody: { values },
    });

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    console.error("POST /tasks:", e?.message || e);
    return NextResponse.json({ error: "append_failed", detail: e?.message }, { status: 500 });
  }
}
