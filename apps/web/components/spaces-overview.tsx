"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  useCreateSpaceMutation,
  useDeleteSpaceMutation,
  useSpacesQuery
} from "../lib/queries";
import { Sidebar } from "./sidebar";

export function SpacesOverview() {
  const router = useRouter();
  const spacesQuery = useSpacesQuery();
  const createSpaceMutation = useCreateSpaceMutation();
  const deleteSpaceMutation = useDeleteSpaceMutation();

  const spaces = spacesQuery.data ?? [];

  async function handleCreateSpace(name: string) {
    const space = await createSpaceMutation.mutateAsync({
      name: name.trim() || "Untitled Space"
    });

    router.push(`/space/${space.id}`);
  }

  async function handleDeleteSpace(spaceId: string) {
    await deleteSpaceMutation.mutateAsync(spaceId);
  }

  return (
    <div className="app-shell">
      <Sidebar
        spaces={spaces}
        creating={createSpaceMutation.isPending}
        deleting={deleteSpaceMutation.isPending}
        onCreateSpace={handleCreateSpace}
        onDeleteSpace={handleDeleteSpace}
      />

      <main className="landing-panel">
        <section className="hero-panel">
          <p className="eyebrow">MVP workspace</p>
          <h1>Map documents, tasks, media, and references in one visual canvas.</h1>
          <p className="hero-copy">
            Create a space, drop nodes on the board, and let wiki-links generate related notes and
            references automatically.
          </p>
        </section>

        <section className="space-grid">
          {spaces.map((space) => (
            <Link key={space.id} href={`/space/${space.id}`} className="space-card">
              <span className="space-card-meta">SPACE</span>
              <strong>{space.name}</strong>
              <p>{space._count?.nodes ?? 0} nodes ready for editing.</p>
            </Link>
          ))}

          {spaces.length === 0 ? (
            <div className="empty-state">
              <strong>No spaces yet.</strong>
              <p>Create your first workspace from the left sidebar.</p>
            </div>
          ) : null}
        </section>
      </main>
    </div>
  );
}
