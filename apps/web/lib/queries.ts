"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "./api";
import { Connection, ConnectionInput, KnowledgeNode, NodeInput, NodePatch, Space, SpaceInput } from "./types";

const queryKeys = {
  spaces: ["spaces"] as const,
  nodes: (spaceId: string) => ["nodes", spaceId] as const,
  connections: (spaceId: string) => ["connections", spaceId] as const
};

export function useSpacesQuery() {
  return useQuery({
    queryKey: queryKeys.spaces,
    queryFn: async () => {
      const response = await api.get<Space[]>("/spaces");
      return response.data;
    }
  });
}

export function useNodesQuery(spaceId: string) {
  return useQuery({
    queryKey: queryKeys.nodes(spaceId),
    enabled: Boolean(spaceId),
    queryFn: async () => {
      const response = await api.get<KnowledgeNode[]>("/nodes", {
        params: {
          spaceId
        }
      });

      return response.data;
    }
  });
}

export function useConnectionsQuery(spaceId: string) {
  return useQuery({
    queryKey: queryKeys.connections(spaceId),
    enabled: Boolean(spaceId),
    queryFn: async () => {
      const response = await api.get<Connection[]>("/connections", {
        params: {
          spaceId
        }
      });

      return response.data;
    }
  });
}

export function useCreateSpaceMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: SpaceInput) => {
      const response = await api.post<Space>("/spaces", payload);
      return response.data;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.spaces });
    }
  });
}

export function useDeleteSpaceMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (spaceId: string) => {
      const response = await api.delete<Space>(`/spaces/${spaceId}`);
      return response.data;
    },
    onSuccess: async (_, spaceId) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.spaces }),
        queryClient.removeQueries({ queryKey: queryKeys.nodes(spaceId) }),
        queryClient.removeQueries({ queryKey: queryKeys.connections(spaceId) })
      ]);
    }
  });
}

export function useCreateNodeMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: NodeInput) => {
      const response = await api.post<KnowledgeNode>("/nodes", payload);
      return response.data;
    },
    onSuccess: async (node) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.nodes(node.spaceId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.connections(node.spaceId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.spaces })
      ]);
    }
  });
}

export function useUpdateNodeMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: { id: string; patch: NodePatch }) => {
      const response = await api.patch<KnowledgeNode>(`/nodes/${payload.id}`, payload.patch);
      return response.data;
    },
    onSuccess: async (node) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.nodes(node.spaceId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.connections(node.spaceId) })
      ]);
    }
  });
}

export function useDeleteNodeMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: { id: string; spaceId: string }) => {
      const response = await api.delete<KnowledgeNode>(`/nodes/${payload.id}`);
      return { node: response.data, spaceId: payload.spaceId };
    },
    onSuccess: async ({ spaceId }) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.nodes(spaceId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.connections(spaceId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.spaces })
      ]);
    }
  });
}

export function useCreateConnectionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: ConnectionInput & { spaceId: string }) => {
      const { spaceId, ...connection } = payload;
      const response = await api.post<Connection>("/connections", connection);
      return { connection: response.data, spaceId: payload.spaceId };
    },
    onSuccess: async ({ spaceId }) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.connections(spaceId) });
    }
  });
}

export function useDeleteConnectionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: { id: string; spaceId: string }) => {
      const response = await api.delete<Connection>(`/connections/${payload.id}`);
      return { connection: response.data, spaceId: payload.spaceId };
    },
    onSuccess: async ({ spaceId }) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.connections(spaceId) });
    }
  });
}
