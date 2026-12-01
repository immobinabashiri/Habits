import { NextResponse } from "next/server";
import { readJson, respond } from "@/lib/api/http";
import { requireUserId } from "@/lib/auth/session";
import { setDayStart } from "@/lib/services/settings";
import { parseOrThrow } from "@/lib/validation/parse";
import { dayStartSchema } from "@/lib/validation/settings";

// PUT /api/user/day-start   body: { "dayStart": "04:00" }   (00:00 to 11:59)
export function PUT(request: Request) {
  return respond(async () => {
    const userId = await requireUserId();
    const input = parseOrThrow(dayStartSchema, await readJson(request));
    return NextResponse.json({ dayStart: await setDayStart(userId, input) });
  });
}
