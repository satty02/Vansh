import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { redis } from "@/lib/store";

// Called once a day by the Vercel cron in vercel.json. Upstash archives free databases
// after 14 days without commands, so this small write keeps the database active.
// If CRON_SECRET is set in Vercel, Vercel sends it as a Bearer token and only those calls are accepted.
function authorized(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return true;
  const expected = Buffer.from(`Bearer ${secret}`);
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function GET(request: NextRequest) {
  if (!authorized(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    await redis().set("keep-alive", new Date().toISOString());
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Could not reach the database." }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
