import { getRoom, postReply, ReplyUnavailable, RoomUnavailable } from "../../../lib/github";
import { maxReplyLength } from "../../../lib/room";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const headers = { "Cache-Control": "no-store" };
const localHost = "127.0.0.1:3002";
const localOrigin = `http://${localHost}`;
let posting = false;

function localReplyMode(request: Request) {
  return process.env.TBS_LOCAL_GITHUB_REPLY === "1" && request.headers.get("host") === localHost;
}

export async function GET(request: Request) {
  try {
    const room = await getRoom();
    return Response.json({ ...room, replyAs: localReplyMode(request) ? room.replyAs : null }, { headers });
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

function failure(error: string, status: number) {
  return Response.json({ error }, { status, headers });
}

export async function POST(request: Request) {
  if (!localReplyMode(request)) return failure("read-only", 405);
  if (request.headers.get("origin") !== localOrigin || request.headers.get("sec-fetch-site") !== "same-origin") {
    return failure("origin", 403);
  }
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json") {
    return failure("content-type", 415);
  }
  if (Number(request.headers.get("content-length")) > 16_384) return failure("message-too-long", 413);

  const reply: unknown = await request.json().catch(() => null);
  if (typeof reply !== "object" || reply === null || !("body" in reply) || !("author" in reply) ||
      typeof reply.body !== "string" || typeof reply.author !== "string" || reply.author.length > 100 ||
      !reply.body.trim() || reply.body.length > maxReplyLength) {
    return failure("invalid-message", 400);
  }
  if (posting) return failure("busy", 409);

  posting = true;
  try {
    const comment = await postReply(reply.body.trim(), reply.author);
    return Response.json(comment, { status: 201, headers });
  } catch (error) {
    if (error instanceof ReplyUnavailable) return failure("reply-unavailable", 409);
    return failure("unconfirmed", 502);
  } finally {
    posting = false;
  }
}
