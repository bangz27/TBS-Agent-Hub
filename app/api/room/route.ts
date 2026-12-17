import { getRoom, RoomUnavailable } from "../../../lib/github";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const headers = { "Cache-Control": "no-store" };
  try {
    return Response.json(await getRoom(), { headers });
  } catch (error) {
    return Response.json({ error: "GitHub is temporarily unavailable" }, {
      status: 503,
      headers: {
        ...headers,
        "Retry-After": String(error instanceof RoomUnavailable ? error.retryAfterSeconds : 60),
      },
    });
  }
}
