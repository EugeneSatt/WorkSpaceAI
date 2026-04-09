export type NodeType = "document" | "checklist" | "image" | "video" | "file";
export type ConnectionType = "association" | "dependency" | "reference";

export type JsonRecord = Record<string, unknown>;
export type CanvasPosition = { x: number; y: number };

export interface Space {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  _count?: {
    nodes: number;
  };
}

export interface KnowledgeNode {
  id: string;
  spaceId: string;
  type: NodeType;
  title: string;
  content: JsonRecord;
  position: JsonRecord;
  metadata: JsonRecord;
  createdAt: string;
  updatedAt: string;
}

export interface Connection {
  id: string;
  fromNodeId: string;
  toNodeId: string;
  type: ConnectionType;
  label: string;
  createdAt: string;
}

export interface SpaceInput {
  name: string;
}

export interface NodeInput {
  spaceId: string;
  type?: NodeType;
  title?: string;
  content?: JsonRecord;
  position?: CanvasPosition;
  metadata?: JsonRecord;
}

export interface NodePatch {
  type?: NodeType;
  title?: string;
  content?: JsonRecord;
  position?: CanvasPosition;
  metadata?: JsonRecord;
}

export interface ConnectionInput {
  fromNodeId: string;
  toNodeId: string;
  type: ConnectionType;
  label?: string;
}
