"use client";

import { useEffect, useState } from "react";

import {
  buildNodeContent,
  getConnectionDescription,
  getNodeEditorValue
} from "../lib/node-helpers";
import { Connection, ConnectionInput, ConnectionType, KnowledgeNode, NodeType } from "../lib/types";

type EditorPanelProps = {
  selectedNode: KnowledgeNode | null;
  nodes: KnowledgeNode[];
  connections: Connection[];
  saving?: boolean;
  deleting?: boolean;
  linking?: boolean;
  unlinking?: boolean;
  onSaveNode: (
    id: string,
    payload: {
      title: string;
      type: NodeType;
      content: Record<string, unknown>;
    }
  ) => Promise<void>;
  onDeleteNode: (id: string) => Promise<void>;
  onCreateConnection: (payload: ConnectionInput) => Promise<void>;
  onDeleteConnection: (connectionId: string) => Promise<void>;
};

export function EditorPanel({
  selectedNode,
  nodes,
  connections,
  saving,
  deleting,
  linking,
  unlinking,
  onSaveNode,
  onDeleteNode,
  onCreateConnection,
  onDeleteConnection
}: EditorPanelProps) {
  const [title, setTitle] = useState("");
  const [type, setType] = useState<NodeType>("document");
  const [body, setBody] = useState("");
  const [targetNodeId, setTargetNodeId] = useState("");
  const [connectionType, setConnectionType] = useState<ConnectionType>("association");
  const [connectionLabel, setConnectionLabel] = useState("");

  useEffect(() => {
    if (!selectedNode) {
      setTitle("");
      setType("document");
      setBody("");
      setTargetNodeId("");
      setConnectionType("association");
      setConnectionLabel("");
      return;
    }

    setTitle(selectedNode.title);
    setType(selectedNode.type);
    setBody(getNodeEditorValue(selectedNode));
    setTargetNodeId("");
    setConnectionType("association");
    setConnectionLabel("");
  }, [selectedNode]);

  if (!selectedNode) {
    return (
      <aside className="editor-panel">
        <div className="editor-placeholder">
          <strong>Select a node.</strong>
          <p>Edit titles, content, and links from this panel.</p>
        </div>
      </aside>
    );
  }

  const relatedConnections = connections.filter(
    (connection) =>
      connection.fromNodeId === selectedNode.id || connection.toNodeId === selectedNode.id
  );

  return (
    <aside className="editor-panel">
      <div className="editor-section">
        <div className="editor-header">
          <div>
            <strong>Node editor</strong>
            <p>{selectedNode.id}</p>
          </div>
          <button
            type="button"
            className="danger-button"
            disabled={deleting}
            onClick={async () => {
              const confirmed = window.confirm(`Delete "${selectedNode.title}"?`);
              if (!confirmed) {
                return;
              }

              await onDeleteNode(selectedNode.id);
            }}
          >
            Delete
          </button>
        </div>

        <label className="field">
          <span>Title</span>
          <input className="text-input" value={title} onChange={(event) => setTitle(event.target.value)} />
        </label>

        <label className="field">
          <span>Type</span>
          <select
            className="select-input"
            value={type}
            onChange={(event) => setType(event.target.value as NodeType)}
          >
            <option value="document">Document</option>
            <option value="checklist">Checklist</option>
            <option value="image">Image</option>
            <option value="video">Video</option>
            <option value="file">File</option>
          </select>
        </label>

        <label className="field">
          <span>{getFieldLabel(type)}</span>
          <textarea
            className="textarea-input"
            value={body}
            onChange={(event) => setBody(event.target.value)}
            placeholder={getFieldPlaceholder(type)}
          />
        </label>

        {selectedNode.type === "video" && typeof selectedNode.content.embedUrl === "string" ? (
          <div className="media-preview">
            <iframe
              src={selectedNode.content.embedUrl}
              title={selectedNode.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : null}

        <button
          type="button"
          className="primary-button"
          disabled={saving}
          onClick={async () => {
            await onSaveNode(selectedNode.id, {
              title: title.trim() || "Untitled note",
              type,
              content: buildNodeContent(type, body)
            });
          }}
        >
          Save Changes
        </button>
      </div>

      <div className="editor-section">
        <div className="editor-subheader">
          <strong>Create connection</strong>
          <p>Manual links complement wiki-link references.</p>
        </div>

        <label className="field">
          <span>Target node</span>
          <select
            className="select-input"
            value={targetNodeId}
            onChange={(event) => setTargetNodeId(event.target.value)}
          >
            <option value="">Select target</option>
            {nodes
              .filter((node) => node.id !== selectedNode.id)
              .map((node) => (
                <option key={node.id} value={node.id}>
                  {node.title}
                </option>
              ))}
          </select>
        </label>

        <label className="field">
          <span>Relationship</span>
          <select
            className="select-input"
            value={connectionType}
            onChange={(event) => setConnectionType(event.target.value as ConnectionType)}
          >
            <option value="association">Association</option>
            <option value="dependency">Dependency</option>
            <option value="reference">Reference</option>
          </select>
        </label>

        <label className="field">
          <span>Label</span>
          <input
            className="text-input"
            value={connectionLabel}
            onChange={(event) => setConnectionLabel(event.target.value)}
            placeholder="Optional label"
          />
        </label>

        <button
          type="button"
          className="secondary-button"
          disabled={!targetNodeId || linking}
          onClick={async () => {
            if (!targetNodeId) {
              return;
            }

            await onCreateConnection({
              fromNodeId: selectedNode.id,
              toNodeId: targetNodeId,
              type: connectionType,
              label: connectionLabel.trim() || undefined
            });

            setTargetNodeId("");
            setConnectionLabel("");
            setConnectionType("association");
          }}
        >
          Link Nodes
        </button>
      </div>

      <div className="editor-section">
        <div className="editor-subheader">
          <strong>Connections</strong>
          <p>{relatedConnections.length} active links</p>
        </div>

        <div className="connection-list">
          {relatedConnections.map((connection) => (
            <div key={connection.id} className="connection-row">
              <span>{getConnectionDescription(connection, nodes, selectedNode.id)}</span>
              <button
                type="button"
                className="ghost-icon-button"
                disabled={unlinking}
                onClick={async () => {
                  await onDeleteConnection(connection.id);
                }}
              >
                Remove
              </button>
            </div>
          ))}

          {relatedConnections.length === 0 ? (
            <p className="muted-copy">No connections yet. Wiki-links and manual links will show here.</p>
          ) : null}
        </div>
      </div>
    </aside>
  );
}

function getFieldLabel(type: NodeType): string {
  if (type === "document") {
    return "Content";
  }

  if (type === "checklist") {
    return "Checklist items";
  }

  if (type === "image") {
    return "Image URL or data URL";
  }

  if (type === "video") {
    return "YouTube URL";
  }

  return "Name on first line, URL on second line";
}

function getFieldPlaceholder(type: NodeType): string {
  if (type === "document") {
    return "Use [[wiki-links]] to auto-create connected notes.";
  }

  if (type === "checklist") {
    return "One task per line";
  }

  if (type === "image") {
    return "https://example.com/image.png";
  }

  if (type === "video") {
    return "https://www.youtube.com/watch?v=...";
  }

  return "Quarterly roadmap\nhttps://example.com/roadmap.pdf";
}
