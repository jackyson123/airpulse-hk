import { NextResponse } from "next/server";
import { getAirPulseData } from "@/lib/airpulse";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";

export async function GET() {
  const data = await getAirPulseData();
  return NextResponse.json(data, {
    status: 200,
    headers: {
      "cache-control": "no-store, max-age=0, must-revalidate",
    },
  });
}
