export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { sheets, SHEET_ID, a1 } from "@/lib/googleSheets";

// Tab must exist and match exactly (case/spacing)
const CLIENTS_TAB = "Clients";
// Columns (row 1): ID | Name | Phone | Email | Address | CreatedAt | UpdatedAt

export async function GET() {
  try {
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId: SHEET_ID,
      range: a1(CLIENTS_TAB, "A:Z"),
    });
    const rows = res.data.values ?? [];
    return NextResponse.json({ rows });
  } catch (e: any) {
    console.error("GET /clients:", e?.message || e);
    return NextResponse.json({ error: "read_failed", detail: e?.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const values = [[
      body.id, body.name, body.phone, body.email, body.address ?? "",
      new Date().toISOString(), new Date().toISOString()
    ]];

    await sheets.spreadsheets.values.append({
      spreadsheetId: SHEET_ID,
      range: a1(CLIENTS_TAB, "A:Z"),
      valueInputOption: "RAW",
      insertDataOption: "INSERT_ROWS",
      requestBody: { values },
    });

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    console.error("POST /clients:", e?.message || e);
    return NextResponse.json({ error: "append_failed", detail: e?.message }, { status: 500 });
  }
}
