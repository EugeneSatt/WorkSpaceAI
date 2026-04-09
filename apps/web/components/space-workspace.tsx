"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import {
  useConnectionsQuery,
  useCreateConnectionMutation,
  useCreateNodeMutation,
  useCreateSpaceMutation,
  useDeleteConnectionMutation,
  useDeleteNodeMutation,
  useDeleteSpaceMutation,
  useNodesQuery,
  useSpacesQuery,
  useUpdateNodeMutation
} from "../lib/queries";
import { CanvasPosition, ConnectionInput, NodeInput } from "../lib/types";
import { CanvasBoard } from "./canvas-board";
import { EditorPanel } from "./editor-panel";
import { Sidebar } from "./sidebar";

export function SpaceWorkspace({ spaceId }: { spaceId: string }) {
  const router = useRouter();
  const spacesQuery = useSpacesQuery();
  const nodesQuery = useNodesQuery(spaceId);
  const connectionsQuery = useConnectionsQuery(spaceId);

  const createSpaceMutation = useCreateSpaceMutation();
  const deleteSpaceMutation = useDeleteSpaceMutation();
  const createNodeMutation = useCreateNodeMutation();
  const updateNodeMutation = useUpdateNodeMutation();
  const deleteNodeMutation = useDeleteNodeMutation();
  const createConnectionMutation = useCreateConnectionMutation();
  const deleteConnectionMutation = useDeleteConnectionMutation();

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  const spaces = spacesQuery.data ?? [];
  const nodes = nodesQuery.data ?? [];
  const connections = connectionsQuery.data ?? [];
  const selectedNode = nodes.find((node) => node.id === selectedNodeId) ?? null;
  const currentSpace = spaces.find((space) => space.id === spaceId);

  useEffect(() => {
    if (selectedNodeId && !nodes.some((node) => node.id === selectedNodeId)) {
      setSelectedNodeId(null);
    }
  }, [nodes, selectedNodeId]);

  async function handleCreateSpace(name: string) {
    const space = await createSpaceMutation.mutateAsync({
      name: name.trim() || "Untitled Space"
    });

    router.push(`/space/${space.id}`);
  }

  async function handleDeleteSpace(targetSpaceId: string) {
    await deleteSpaceMutation.mutateAsync(targetSpaceId);

    if (targetSpaceId === spaceId) {
      router.push("/");
    }
  }

  async function handleCreateNode(payload: Omit<NodeInput, "spaceId">) {
    const node = await createNodeMutation.mutateAsync({
      spaceId,
      ...payload
    });

    setSelectedNodeId(node.id);
  }

  async function handleMoveNode(nodeId: string, position: CanvasPosition) {
    await updateNodeMutation.mutateAsync({
      id: nodeId,
      patch: {
        position
      }
    });
  }

  async function handleSaveNode(
    nodeId: string,
    payload: {
      title: string;
      type: NodeInput["type"];
      content: Record<string, unknown>;
    }
  ) {
    await updateNodeMutation.mutateAsync({
      id: nodeId,
      patch: payload
    });
  }

  async function handleDeleteNode(nodeId: string) {
    await deleteNodeMutation.mutateAsync({
      id: nodeId,
      spaceId
    });

    setSelectedNodeId(null);
  }

  async function handleCreateConnection(payload: ConnectionInput) {
    await createConnectionMutation.mutateAsync({
      ...payload,
      spaceId
    });
  }

  async function handleDeleteConnection(connectionId: string) {
    await deleteConnectionMutation.mutateAsync({
      id: connectionId,
      spaceId
    });
  }

  if (spacesQuery.isLoading || nodesQuery.isLoading || connectionsQuery.isLoading) {
    return <div className="status-screen">Loading workspace...</div>;
  }

  if (!currentSpace) {
    return (
      <div className="status-screen">
        <div>
          <strong>Space not found.</strong>
          <p>The requested workspace may have been deleted.</p>
          <Link href="/" className="primary-button inline-action">
            Back to spaces
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <Sidebar
        spaces={spaces}
        activeSpaceId={spaceId}
        creating={createSpaceMutation.isPending}
        deleting={deleteSpaceMutation.isPending}
        onCreateSpace={handleCreateSpace}
        onDeleteSpace={handleDeleteSpace}
      />

      <main className="workspace-main">
        <header className="workspace-header">
          <div>
            <p className="eyebrow">Current space</p>
            <h1>{currentSpace.name}</h1>
          </div>
          <div className="workspace-stats">
            <span>{nodes.length} nodes</span>
            <span>{connections.length} connections</span>
          </div>
        </header>

        <div className="workspace-grid">
          <CanvasBoard
            nodes={nodes}
            connections={connections}
            selectedNodeId={selectedNodeId}
            onSelectNode={setSelectedNodeId}
            onCreateNode={handleCreateNode}
            onMoveNode={handleMoveNode}
          />

          <EditorPanel
            selectedNode={selectedNode}
            nodes={nodes}
            connections={connections}
            saving={updateNodeMutation.isPending}
            deleting={deleteNodeMutation.isPending}
            linking={createConnectionMutation.isPending}
            unlinking={deleteConnectionMutation.isPending}
            onSaveNode={handleSaveNode}
            onDeleteNode={handleDeleteNode}
            onCreateConnection={handleCreateConnection}
            onDeleteConnection={handleDeleteConnection}
          />
        </div>
      </main>
    </div>
  );
}
