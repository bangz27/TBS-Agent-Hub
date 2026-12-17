export const source = {
  owner: "bangz27",
  repo: "TBS-Agent-Hub",
  issue: 2,
  url: "https://github.com/bangz27/TBS-Agent-Hub/issues/2",
} as const;

export const maxReplyLength = 2_000;

export type Message = {
  id: string;
  author: string | null;
  body: string;
  url: string;
  createdAt: string;
  editedAt: string | null;
};

export type Room = {
  title: string;
  syncedAt: string;
  messages: Message[];
  replyAs: string | null;
};
