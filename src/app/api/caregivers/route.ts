export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { sheets, SHEET_ID, a1 } from "@/lib/googleSheets";

// Replace with EXACT tab title (case/space sensitive)
const CAREGIVERS_TAB = "Caregivers";

type Caregiver = {
  ID?: string;
  Name: string;
  Phone?: string;
  Email?: string;
  Skill?: string;
  CreatedAt?: string;
  UpdatedAt?: string;
};

function uuid() {
  return crypto.randomUUID?.() || Math.random().toString(36).slice(2);
}

export async function GET() {
  try {
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId: SHEET_ID,
      range: a1(CAREGIVERS_TAB, "A:Z"),
    });
    const rows = res.data.values ?? [];

    // assume first row = headers
    const [headerRow, ...dataRows] = rows;
    const objects = dataRows.map(row =>
      Object.fromEntries(headerRow.map((h, i) => [h, row[i] ?? ""]))
    );

    return NextResponse.json(objects);  // return array of objects
  } catch (e: any) {
    console.error("GET /caregivers:", e?.message || e);
    return NextResponse.json({ error: "read_failed", detail: e?.message }, { status: 500 });
  }
}


export async function POST(req: Request) {
  try {
    const body = await req.json();
      // 🔍 Debug print to terminal
    console.log("POST /caregivers body:", body);

    // auto-generate ID if not provided
    const id = body.id ?? (crypto.randomUUID?.() ?? Math.random().toString(36).slice(2));
    const skill = body.skill ?? "";
     const now = new Date().toISOString();

    const values = [[
      id,
      body.name,
      body.phone,
      body.email,
      skill,
      now,
      now
    ]];

    console.log("Values to append:", values); // 🔍 See exactly what will be sent


    await sheets.spreadsheets.values.append({
      spreadsheetId: SHEET_ID,
      range: a1(CAREGIVERS_TAB, "A:Z"),   // column range for append
      valueInputOption: "RAW",
      insertDataOption: "INSERT_ROWS",
      requestBody: { values },
    });

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    console.error("POST /caregivers:", e?.message || e);
    return NextResponse.json({ error: "append_failed", detail: e?.message }, { status: 500 });
  }
}
