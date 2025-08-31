export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { sheets, SHEET_ID } from "@/lib/googleSheets";

export async function GET() {
  console.log("ROUTE DEBUG SHEET_ID:", SHEET_ID);
  const meta = await sheets.spreadsheets.get({ spreadsheetId: SHEET_ID });
  const titles = meta.data.sheets?.map(s => s.properties?.title);
  return NextResponse.json({ titles });
}
