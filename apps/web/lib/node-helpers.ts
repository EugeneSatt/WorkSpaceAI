import { CanvasPosition, Connection, ConnectionType, KnowledgeNode, NodeType } from "./types";

export function getNodePosition(node: KnowledgeNode): CanvasPosition {
  const value = node.position ?? {};
  const x = Number(value.x);
  const y = Number(value.y);

  return {
    x: Number.isFinite(x) ? x : 120,
    y: Number.isFinite(y) ? y : 120
  };
}

export function getNodeEditorValue(node: KnowledgeNode): string {
  const content = node.content ?? {};

  if (node.type === "document") {
    return asString(content.text);
  }

  if (node.type === "checklist") {
    const items = Array.isArray(content.items)
      ? content.items.filter((item): item is string => typeof item === "string")
      : [];

    return items.join("\n");
  }

  if (node.type === "image" || node.type === "video") {
    return asString(content.url);
  }

  return [asString(content.name), asString(content.url)].filter(Boolean).join("\n");
}

export function buildNodeContent(type: NodeType, rawValue: string): Record<string, unknown> {
  const value = rawValue.trim();

  if (type === "document") {
    return { text: rawValue };
  }

  if (type === "checklist") {
    return {
      items: rawValue
        .split("\n")
        .map((item) => item.trim())
        .filter(Boolean)
    };
  }

  if (type === "image") {
    return { url: value };
  }

  if (type === "video") {
    return { url: value };
  }

  const [nameLine, ...rest] = rawValue.split("\n");
  return {
    name: nameLine?.trim() || "File",
    url: rest.join("\n").trim()
  };
}

export function getNodePreview(node: KnowledgeNode): string {
  if (node.type === "document") {
    return clip(asString(node.content.text) || "Double-click the canvas to add notes.");
  }

  if (node.type === "checklist") {
    const items = Array.isArray(node.content.items)
      ? node.content.items.filter((item): item is string => typeof item === "string")
      : [];

    return clip(items.slice(0, 3).map((item) => `- ${item}`).join("\n") || "Checklist");
  }

  if (node.type === "image") {
    return clip(asString(node.content.url) || "Paste an image URL or image file.");
  }

  if (node.type === "video") {
    return clip(asString(node.content.url) || "Paste a YouTube URL.");
  }

  return clip(asString(node.content.name) || asString(node.content.url) || "Attach a file URL.");
}

export function getNodeBadge(type: NodeType): string {
  if (type === "document") {
    return "DOC";
  }

  if (type === "checklist") {
    return "TASK";
  }

  if (type === "image") {
    return "IMG";
  }

  if (type === "video") {
    return "VID";
  }

  return "FILE";
}

export function getConnectionTone(type: ConnectionType): string {
  if (type === "association") {
    return "connection-association";
  }

  if (type === "dependency") {
    return "connection-dependency";
  }

  return "connection-reference";
}

export function getConnectionDescription(
  connection: Connection,
  nodes: KnowledgeNode[],
  currentNodeId: string
): string {
  const otherNodeId =
    connection.fromNodeId === currentNodeId ? connection.toNodeId : connection.fromNodeId;
  const otherNode = nodes.find((node) => node.id === otherNodeId);
  const direction = connection.fromNodeId === currentNodeId ? "to" : "from";
  const label = connection.label ? ` (${connection.label})` : "";

  return `${connection.type} ${direction} ${otherNode?.title ?? "Untitled"}${label}`;
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function clip(value: string, length = 110): string {
  return value.length <= length ? value : `${value.slice(0, length - 3)}...`;
}
