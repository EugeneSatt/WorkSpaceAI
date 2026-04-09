import { NodeType, Prisma } from "@prisma/client";

export type JsonRecord = Record<string, unknown>;
export type NodePosition = { x: number; y: number };

const IMAGE_URL_PATTERN =
  /^(https?:\/\/.*\.(?:png|jpg|jpeg|gif|webp|svg)(?:\?.*)?)|(data:image\/[a-zA-Z+.-]+;base64,)/i;
const WIKI_LINK_PATTERN = /\[\[([^[\]]+)\]\]/g;

export function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function readString(value: unknown): string | undefined {
  if (typeof value !== "string") {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export function normalizePosition(
  value: unknown,
  fallback: NodePosition = { x: 120, y: 120 }
): Prisma.InputJsonObject {
  if (!isRecord(value)) {
    return fallback as Prisma.InputJsonObject;
  }

  const x = Number(value.x);
  const y = Number(value.y);

  return {
    x: Number.isFinite(x) ? x : fallback.x,
    y: Number.isFinite(y) ? y : fallback.y
  } as Prisma.InputJsonObject;
}

export function readPosition(value: unknown): NodePosition {
  const position = normalizePosition(value) as unknown as NodePosition;

  return {
    x: Number(position.x),
    y: Number(position.y)
  };
}

export function normalizeMetadata(value: unknown, fallback?: unknown): Prisma.InputJsonObject {
  if (isRecord(value)) {
    return value as Prisma.InputJsonObject;
  }

  if (isRecord(fallback)) {
    return fallback as Prisma.InputJsonObject;
  }

  return {} as Prisma.InputJsonObject;
}

export function readContent(value: unknown): JsonRecord {
  return isRecord(value) ? value : {};
}

export function contentToText(content: unknown): string {
  const record = readContent(content);
  return (
    readString(record.text) ??
    readString(record.url) ??
    readString(record.name) ??
    ""
  );
}

export function normalizeContent(type: NodeType, value: unknown): Prisma.InputJsonObject {
  const record = readContent(value);

  if (type === NodeType.document) {
    return {
      text: contentToText(record)
    } as Prisma.InputJsonObject;
  }

  if (type === NodeType.checklist) {
    const items = Array.isArray(record.items)
      ? record.items.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
      : contentToText(record)
          .split("\n")
          .map((item) => item.trim())
          .filter(Boolean);

    return {
      items
    } as Prisma.InputJsonObject;
  }

  if (type === NodeType.image) {
    return {
      url: readString(record.url) ?? contentToText(record) ?? ""
    } as Prisma.InputJsonObject;
  }

  if (type === NodeType.video) {
    const url = readString(record.url) ?? contentToText(record) ?? "";
    return {
      url,
      embedUrl: extractYouTubeEmbedUrl(url) ?? readString(record.embedUrl) ?? ""
    } as Prisma.InputJsonObject;
  }

  return {
    url: readString(record.url) ?? "",
    name: readString(record.name) ?? readString(record.fileName) ?? ""
  } as Prisma.InputJsonObject;
}

export function inferNodeType(type: NodeType, content: unknown): NodeType {
  if (type !== NodeType.document) {
    return type;
  }

  const text = contentToText(content);
  if (extractYouTubeEmbedUrl(text)) {
    return NodeType.video;
  }

  if (isImageSource(text)) {
    return NodeType.image;
  }

  return type;
}

export function deriveTitle(
  explicitTitle: string | undefined,
  type: NodeType,
  content: unknown,
  fallbackTitle?: string
): string {
  const title = readString(explicitTitle);
  if (title) {
    return title;
  }

  const fallback = readString(fallbackTitle);
  if (fallback) {
    return fallback;
  }

  if (type === NodeType.document) {
    const text = contentToText(content);
    const firstLine = text
      .split("\n")
      .map((line) => line.trim())
      .find(Boolean);

    return truncate(firstLine ?? "Untitled note", 80);
  }

  if (type === NodeType.checklist) {
    const record = readContent(content);
    const firstItem = Array.isArray(record.items)
      ? record.items.find((item): item is string => typeof item === "string" && item.trim().length > 0)
      : undefined;

    return truncate(firstItem ?? "Checklist", 80);
  }

  if (type === NodeType.image) {
    return "Image";
  }

  if (type === NodeType.video) {
    return "Video";
  }

  const record = readContent(content);
  return readString(record.name) ?? "File";
}

export function extractWikiLinks(text: string): string[] {
  const links = new Set<string>();
  let match: RegExpExecArray | null = WIKI_LINK_PATTERN.exec(text);

  while (match) {
    const title = match[1]?.trim();
    if (title) {
      links.add(title);
    }
    match = WIKI_LINK_PATTERN.exec(text);
  }

  WIKI_LINK_PATTERN.lastIndex = 0;
  return [...links];
}

export function toWikiLabel(title: string): string {
  return `[[${title.trim()}]]`;
}

export function isImageSource(value: string): boolean {
  return IMAGE_URL_PATTERN.test(value.trim());
}

export function extractYouTubeEmbedUrl(value: string): string | null {
  const input = value.trim();
  if (!input) {
    return null;
  }

  try {
    const url = new URL(input);
    const host = url.hostname.replace("www.", "");
    let videoId = "";

    if (host === "youtu.be") {
      videoId = url.pathname.replace("/", "");
    }

    if (host === "youtube.com" || host === "m.youtube.com") {
      if (url.pathname === "/watch") {
        videoId = url.searchParams.get("v") ?? "";
      } else if (url.pathname.startsWith("/embed/")) {
        videoId = url.pathname.split("/embed/")[1] ?? "";
      } else if (url.pathname.startsWith("/shorts/")) {
        videoId = url.pathname.split("/shorts/")[1] ?? "";
      }
    }

    if (!videoId) {
      return null;
    }

    return `https://www.youtube.com/embed/${videoId}`;
  } catch {
    return null;
  }
}

function truncate(value: string, maxLength: number): string {
  return value.length <= maxLength ? value : `${value.slice(0, maxLength - 3)}...`;
}
