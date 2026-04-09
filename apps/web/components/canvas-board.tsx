"use client";

import { useEffect, useRef, useState, type ClipboardEvent, type MouseEvent } from "react";

import { getConnectionTone, getNodeBadge, getNodePosition, getNodePreview } from "../lib/node-helpers";
import { CanvasPosition, Connection, KnowledgeNode, NodeInput } from "../lib/types";

const CARD_WIDTH = 248;
const CARD_HEIGHT = 156;

type CanvasBoardProps = {
  nodes: KnowledgeNode[];
  connections: Connection[];
  selectedNodeId: string | null;
  onSelectNode: (nodeId: string | null) => void;
  onCreateNode: (payload: Omit<NodeInput, "spaceId">) => Promise<void>;
  onMoveNode: (nodeId: string, position: CanvasPosition) => Promise<void>;
};

type DragState = {
  nodeId: string;
  pointerOffsetX: number;
  pointerOffsetY: number;
  x: number;
  y: number;
};

export function CanvasBoard({
  nodes,
  connections,
  selectedNodeId,
  onSelectNode,
  onCreateNode,
  onMoveNode
}: CanvasBoardProps) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const lastPointerRef = useRef<CanvasPosition>({ x: 240, y: 160 });
  const [localNodes, setLocalNodes] = useState(nodes);

  useEffect(() => {
    setLocalNodes(nodes);
  }, [nodes]);

  useEffect(() => {
    function handlePointerMove(event: PointerEvent) {
      const nextPoint = getCanvasPosition(event.clientX, event.clientY, canvasRef.current);
      if (nextPoint) {
        lastPointerRef.current = nextPoint;
      }

      if (!dragRef.current || !nextPoint) {
        return;
      }

      const nextX = nextPoint.x - dragRef.current.pointerOffsetX;
      const nextY = nextPoint.y - dragRef.current.pointerOffsetY;
      dragRef.current = {
        ...dragRef.current,
        x: nextX,
        y: nextY
      };

      setLocalNodes((currentNodes) =>
        currentNodes.map((node) =>
          node.id === dragRef.current?.nodeId
            ? {
                ...node,
                position: {
                  x: nextX,
                  y: nextY
                }
              }
            : node
        )
      );
    }

    function handlePointerUp() {
      if (!dragRef.current) {
        return;
      }

      const completedDrag = dragRef.current;
      dragRef.current = null;
      void onMoveNode(completedDrag.nodeId, {
        x: Math.round(completedDrag.x),
        y: Math.round(completedDrag.y)
      });
    }

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    };
  }, [onMoveNode]);

  let surfaceWidth = 2200;
  let surfaceHeight = 1400;

  for (const node of localNodes) {
    const position = getNodePosition(node);
    surfaceWidth = Math.max(surfaceWidth, position.x + CARD_WIDTH + 320);
    surfaceHeight = Math.max(surfaceHeight, position.y + CARD_HEIGHT + 240);
  }

  async function handleCanvasDoubleClick(event: MouseEvent<HTMLDivElement>) {
    if ((event.target as HTMLElement).closest("[data-node-card='true']")) {
      return;
    }

    const position = getCanvasPosition(event.clientX, event.clientY, canvasRef.current);
    if (!position) {
      return;
    }

    await onCreateNode({
      title: "Untitled note",
      type: "document",
      content: {
        text: ""
      },
      position
    });
  }

  async function handlePaste(event: ClipboardEvent<HTMLDivElement>) {
    const imageFile = [...event.clipboardData.files].find((file) => file.type.startsWith("image/"));

    if (imageFile) {
      event.preventDefault();
      const dataUrl = await readFileAsDataUrl(imageFile);

      await onCreateNode({
        title: imageFile.name || "Pasted image",
        type: "image",
        content: {
          url: dataUrl
        },
        position: lastPointerRef.current,
        metadata: {
          source: "clipboard-image"
        }
      });
      return;
    }

    const pastedText = event.clipboardData.getData("text").trim();
    if (!pastedText) {
      return;
    }

    event.preventDefault();
    await onCreateNode({
      title: pastedText.length < 70 ? pastedText : undefined,
      type: "document",
      content: {
        text: pastedText
      },
      position: lastPointerRef.current,
      metadata: {
        source: "clipboard-text"
      }
    });
  }

  return (
    <section className="canvas-panel">
      <div className="canvas-toolbar">
        <div>
          <strong>Canvas</strong>
          <p>Double-click to create a node. Paste text, images, or YouTube links to drop content.</p>
        </div>
        <span>{localNodes.length} nodes</span>
      </div>

      <div
        ref={canvasRef}
        className="canvas-scroll"
        tabIndex={0}
        onDoubleClick={handleCanvasDoubleClick}
        onPaste={handlePaste}
        onClick={() => onSelectNode(null)}
        onMouseMove={(event) => {
          const point = getCanvasPosition(event.clientX, event.clientY, canvasRef.current);
          if (point) {
            lastPointerRef.current = point;
          }
        }}
      >
        <div className="canvas-surface" style={{ width: surfaceWidth, height: surfaceHeight }}>
          <svg className="connection-layer" width={surfaceWidth} height={surfaceHeight}>
            {connections.map((connection) => {
              const fromNode = localNodes.find((node) => node.id === connection.fromNodeId);
              const toNode = localNodes.find((node) => node.id === connection.toNodeId);

              if (!fromNode || !toNode) {
                return null;
              }

              const from = getNodePosition(fromNode);
              const to = getNodePosition(toNode);
              const x1 = from.x + CARD_WIDTH / 2;
              const y1 = from.y + CARD_HEIGHT / 2;
              const x2 = to.x + CARD_WIDTH / 2;
              const y2 = to.y + CARD_HEIGHT / 2;
              const labelX = (x1 + x2) / 2;
              const labelY = (y1 + y2) / 2;

              return (
                <g key={connection.id} className={getConnectionTone(connection.type)}>
                  <line x1={x1} y1={y1} x2={x2} y2={y2} />
                  <circle cx={x2} cy={y2} r={4} />
                  <text x={labelX} y={labelY}>
                    {connection.label || connection.type}
                  </text>
                </g>
              );
            })}
          </svg>

          {localNodes.map((node) => {
            const position = getNodePosition(node);

            return (
              <article
                key={node.id}
                data-node-card="true"
                className={`node-card node-type-${node.type}${
                  selectedNodeId === node.id ? " selected" : ""
                }`}
                style={{ left: position.x, top: position.y }}
                onClick={(event) => {
                  event.stopPropagation();
                  onSelectNode(node.id);
                }}
                onPointerDown={(event) => {
                  if ((event.target as HTMLElement).closest("button, input, textarea, select")) {
                    return;
                  }

                  const nextPoint = getCanvasPosition(event.clientX, event.clientY, canvasRef.current);
                  if (!nextPoint) {
                    return;
                  }

                  dragRef.current = {
                    nodeId: node.id,
                    pointerOffsetX: nextPoint.x - position.x,
                    pointerOffsetY: nextPoint.y - position.y,
                    x: position.x,
                    y: position.y
                  };
                  onSelectNode(node.id);
                }}
              >
                <div className="node-card-header">
                  <span className="node-badge">{getNodeBadge(node.type)}</span>
                  <strong>{node.title}</strong>
                </div>

                {node.type === "image" && typeof node.content.url === "string" ? (
                  <div
                    className="node-image-preview"
                    style={{ backgroundImage: `url(${node.content.url})` }}
                  />
                ) : null}

                <pre className="node-card-body">{getNodePreview(node)}</pre>
              </article>
            );
          })}

          {localNodes.length === 0 ? (
            <div className="canvas-empty-state">
              <strong>Start the map.</strong>
              <p>Double-click anywhere on the board or paste content to create your first node.</p>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function getCanvasPosition(
  clientX: number,
  clientY: number,
  element: HTMLDivElement | null
): CanvasPosition | null {
  if (!element) {
    return null;
  }

  const rect = element.getBoundingClientRect();
  return {
    x: clientX - rect.left + element.scrollLeft - CARD_WIDTH / 2,
    y: clientY - rect.top + element.scrollTop - CARD_HEIGHT / 2
  };
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new Error("Failed to read image file."));
    reader.readAsDataURL(file);
  });
}
