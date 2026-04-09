"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

import { Space } from "../lib/types";

type SidebarProps = {
  spaces: Space[];
  activeSpaceId?: string;
  creating?: boolean;
  deleting?: boolean;
  onCreateSpace: (name: string) => Promise<void>;
  onDeleteSpace: (spaceId: string) => Promise<void>;
};

export function Sidebar({
  spaces,
  activeSpaceId,
  creating,
  deleting,
  onCreateSpace,
  onDeleteSpace
}: SidebarProps) {
  const [draftName, setDraftName] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await onCreateSpace(draftName);
    setDraftName("");
  }

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <Link href="/" className="brand-link">
          Atlas Board
        </Link>
        <p className="brand-copy">Visual notes, links, and lightweight spatial thinking.</p>
      </div>

      <form className="sidebar-create" onSubmit={handleSubmit}>
        <input
          value={draftName}
          onChange={(event) => setDraftName(event.target.value)}
          placeholder="New space name"
          className="text-input"
        />
        <button className="primary-button" type="submit" disabled={creating}>
          Create Space
        </button>
      </form>

      <div className="sidebar-section">
        <div className="sidebar-section-header">
          <span>Spaces</span>
          <span>{spaces.length}</span>
        </div>

        <div className="space-list">
          {spaces.map((space) => (
            <div
              key={space.id}
              className={`space-list-item${space.id === activeSpaceId ? " active" : ""}`}
            >
              <Link href={`/space/${space.id}`} className="space-list-link">
                <span>{space.name}</span>
                <small>{space._count?.nodes ?? 0} nodes</small>
              </Link>
              <button
                type="button"
                className="ghost-icon-button"
                disabled={deleting}
                onClick={async (event) => {
                  event.preventDefault();
                  const confirmed = window.confirm(`Delete "${space.name}"?`);
                  if (!confirmed) {
                    return;
                  }

                  await onDeleteSpace(space.id);
                }}
              >
                Delete
              </button>
            </div>
          ))}

          {spaces.length === 0 ? <p className="muted-copy">No spaces yet.</p> : null}
        </div>
      </div>
    </aside>
  );
}
