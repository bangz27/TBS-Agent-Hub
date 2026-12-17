import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { source, type Message, type Room } from "./room";

const execute = promisify(execFile);
const refreshInterval = 8_000;
const errorInterval = 60_000;
const query = `
  query($owner: String!, $repo: String!, $issue: Int!, $endCursor: String) {
    viewer { login }
    repository(owner: $owner, name: $repo) {
      visibility
      issue(number: $issue) {
        title id closed locked author { login } body url createdAt lastEditedAt
        comments(first: 100, after: $endCursor) {
          nodes { id author { login } body url createdAt lastEditedAt }
          pageInfo { hasNextPage endCursor }
        }
      }
    }
  }
`;

const replyTargetQuery = `
  query($owner: String!, $repo: String!, $issue: Int!) {
    viewer { login }
    repository(owner: $owner, name: $repo) {
      visibility
      issue(number: $issue) { id url closed locked }
    }
  }
`;

const addCommentMutation = `
  mutation($issueId: ID!, $body: String!) {
    addComment(input: {subjectId: $issueId, body: $body}) {
      commentEdge { node { id author { login } body url createdAt lastEditedAt } }
    }
  }
`;

const sourceVariables = ["-f", `owner=${source.owner}`, "-f", `repo=${source.repo}`, "-F", `issue=${source.issue}`];
const ghOptions = { timeout: 12_000, maxBuffer: 8 * 1024 * 1024 };

function record(value: unknown): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error("Unexpected GitHub object");
  }
  return value as Record<string, unknown>;
}

function string(value: unknown): string {
  if (typeof value !== "string") throw new Error("Unexpected GitHub field");
  return value;
}

function timestamp(value: unknown): string {
  const date = string(value);
  if (!Number.isFinite(Date.parse(date))) throw new Error("Invalid GitHub timestamp");
  return date;
}

function message(value: unknown, isIssue: boolean): Message {
  const item = record(value);
  const url = string(item.url);
  const commentPrefix = source.url + "#issuecomment-";
  if (isIssue ? url !== source.url : !url.startsWith(commentPrefix) || !/^\d+$/.test(url.slice(commentPrefix.length))) {
    throw new Error("Unexpected GitHub URL");
  }

  return {
    id: string(item.id),
    author: item.author === null ? null : string(record(item.author).login),
    body: string(item.body),
    url,
    createdAt: timestamp(item.createdAt),
    editedAt: item.lastEditedAt === null ? null : timestamp(item.lastEditedAt),
  };
}

function viewer(data: Record<string, unknown>): string {
  return string(record(data.viewer).login);
}

function publicIssue(data: Record<string, unknown>): Record<string, unknown> {
  const repository = record(data.repository);
  if (repository.visibility !== "PUBLIC") throw new Error("Source is not public");
  const issue = record(repository.issue);
  if (issue.url !== source.url) throw new Error("Unexpected GitHub issue");
  return issue;
}

function acceptsReplies(issue: Record<string, unknown>): boolean {
  return issue.closed === false && issue.locked === false;
}

async function fetchRoom(): Promise<Room> {
  // The Cloud GitHub CLI handles its existing authentication. The browser never
  // supplies command arguments and the app never reads credentials.
  const { stdout } = await execute("gh", [
    "api", "graphql", "--paginate",
    "-f", `query=${query}`, ...sourceVariables, "--jq", ".data",
  ], ghOptions);

  let title = "";
  let replyAs: string | null = null;
  let opening: Message | undefined;
  const comments = new Map<string, Message>();
  for (const line of stdout.trim().split("\n")) {
    const data = record(JSON.parse(line));
    const issue = publicIssue(data);
    title = string(issue.title);
    replyAs = acceptsReplies(issue) ? viewer(data) : null;
    opening = message(issue, true);
    const nodes = record(issue.comments).nodes;
    if (!Array.isArray(nodes)) throw new Error("Unexpected GitHub comments");
    for (const node of nodes) {
      const comment = message(node, false);
      comments.set(comment.id, comment);
    }
  }
  if (!opening) throw new Error("Missing issue");

  const sorted = [...comments.values()].sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt) || a.url.localeCompare(b.url, "en", { numeric: true }),
  );
  return { title, syncedAt: new Date().toISOString(), messages: [opening, ...sorted], replyAs };
}

let snapshot: Room | undefined;
let inFlight: Promise<Room> | undefined;
let nextCheckAt = 0;
let roomVersion = 0;

export class ReplyUnavailable extends Error {}

export async function postReply(body: string, expectedAuthor: string): Promise<Message> {
  const { stdout } = await execute("gh", [
    "api", "graphql", "-f", `query=${replyTargetQuery}`, ...sourceVariables, "--jq", ".data",
  ], ghOptions);
  const data = record(JSON.parse(stdout));
  const issue = publicIssue(data);
  if (!acceptsReplies(issue) || viewer(data) !== expectedAuthor) throw new ReplyUnavailable();

  // Send the body via stdin, keeping user content out of the shell and process arguments.
  const mutation = execute("gh", ["api", "graphql", "--method", "POST", "--input", "-"], ghOptions);
  mutation.child.stdin?.on("error", () => {
    // The child result reports any failure to execute the mutation.
  });
  mutation.child.stdin?.end(JSON.stringify({
    query: addCommentMutation,
    variables: { issueId: string(issue.id), body },
  }));
  try {
    const result = record(JSON.parse((await mutation).stdout));
    const comment = record(record(result.data).addComment).commentEdge;
    return message(record(comment).node, false);
  } finally {
    // Even a failed response can follow a successful write. Re-read from GitHub.
    roomVersion++;
    nextCheckAt = 0;
  }
}

export class RoomUnavailable extends Error {
  constructor(readonly retryAfterSeconds: number) {
    super("GitHub room unavailable");
  }
}

export async function getRoom(): Promise<Room> {
  if (inFlight) return inFlight;
  const now = Date.now();
  if (now < nextCheckAt) {
    if (snapshot) return snapshot;
    throw new RoomUnavailable(Math.ceil((nextCheckAt - now) / 1000));
  }

  const version = roomVersion;
  inFlight = fetchRoom()
    .then((room) => {
      if (roomVersion === version) {
        snapshot = room;
        nextCheckAt = Date.now() + refreshInterval;
      }
      return room;
    })
    .catch(() => {
      if (roomVersion === version) {
        snapshot = undefined;
        nextCheckAt = Date.now() + errorInterval;
      }
      throw new RoomUnavailable(errorInterval / 1000);
    })
    .finally(() => { inFlight = undefined; });
  return inFlight;
}
