import { useState } from "react";
import { Bookmark, Plus, Check, X, FolderOpen } from "lucide-react";
import { api } from "@/lib/api";
import { useCollections } from "@/hooks/useApi";
import type { Post } from "@/types";

interface Props {
  post: Post;
  onClose: () => void;
  onChanged: () => void; // tell parent to refresh post state
}

export default function SaveMenu({ post, onClose, onChanged }: Props) {
  const { collections, loading, refresh } = useCollections();
  const [newName, setNewName] = useState("");
  const [busy, setBusy] = useState(false);

  const currentLocation = post.saveLocation ?? null;
  const isSaved = currentLocation?.type === "saved";
  const currentCollectionId = currentLocation?.type === "collection" ? currentLocation.collection.id : null;

  async function chooseSaved() {
    setBusy(true);
    try {
      if (currentLocation) {
        await api.post("/move-to-saved", { postId: post.id });
      } else {
        await api.post("/saved", { postId: post.id });
      }
      onChanged();
      onClose();
    } finally {
      setBusy(false);
    }
  }

  async function chooseCollection(collectionId: string) {
    setBusy(true);
    try {
      if (currentLocation) {
        await api.post("/move-to-collection", { postId: post.id, collectionId });
      } else {
        await api.post(`/collections/${collectionId}/items`, { postId: post.id });
      }
      onChanged();
      onClose();
    } finally {
      setBusy(false);
    }
  }

  async function removeSave() {
    setBusy(true);
    try {
      if (currentLocation?.type === "saved") {
        await api.delete(`/saved/${post.id}`);
      } else if (currentLocation?.type === "collection") {
        await api.delete(`/collections/${currentLocation.collection.id}/items/${post.id}`);
      }
      onChanged();
      onClose();
    } finally {
      setBusy(false);
    }
  }

  async function createAndChoose() {
    const name = newName.trim();
    if (!name) return;
    setBusy(true);
    try {
      const res = await api.post("/collections", { name });
      await chooseCollection(res.data.collection.id);
      refresh();
    } finally {
      setBusy(false);
      setNewName("");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center" onClick={onClose}>
      <div
        className="w-full max-w-sm animate-pop rounded-t-2xl border border-neutral-800 bg-neutral-900 p-4 shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-semibold">Save to...</h3>
          <button onClick={onClose} className="rounded-full p-1 text-neutral-400 hover:bg-neutral-800 hover:text-white">
            <X size={18} />
          </button>
        </div>

        <button
          disabled={busy}
          onClick={chooseSaved}
          className="mb-2 flex w-full items-center justify-between rounded-xl border border-neutral-800 bg-neutral-800/60 px-3 py-3 text-left transition hover:bg-neutral-800 disabled:opacity-50"
        >
          <span className="flex items-center gap-2">
            <Bookmark size={18} className={isSaved ? "fill-accent text-accent" : "text-neutral-300"} />
            General Saved
          </span>
          {isSaved && <Check size={18} className="text-accent" />}
        </button>

        <div className="max-h-52 overflow-y-auto pr-1">
          {loading && <p className="py-2 text-sm text-neutral-500">Loading collections...</p>}
          {collections.map((c) => (
            <button
              key={c.id}
              disabled={busy}
              onClick={() => chooseCollection(c.id)}
              className="mb-1.5 flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition hover:bg-neutral-800 disabled:opacity-50"
            >
              <span className="flex items-center gap-2 truncate">
                <FolderOpen size={17} className="shrink-0 text-neutral-400" />
                <span className="truncate">{c.name}</span>
                <span className="text-xs text-neutral-500">({c._count?.items ?? 0})</span>
              </span>
              {currentCollectionId === c.id && <Check size={18} className="shrink-0 text-accent" />}
            </button>
          ))}
        </div>

        <div className="mt-3 flex items-center gap-2 border-t border-neutral-800 pt-3">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && createAndChoose()}
            placeholder="New collection name"
            className="flex-1 rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm outline-none focus:border-accent"
          />
          <button
            disabled={busy || !newName.trim()}
            onClick={createAndChoose}
            className="flex items-center gap-1 rounded-lg bg-accent px-3 py-2 text-sm font-medium text-white transition hover:bg-accent-dark disabled:opacity-40"
          >
            <Plus size={16} /> Create
          </button>
        </div>

        {currentLocation && (
          <button
            disabled={busy}
            onClick={removeSave}
            className="mt-3 w-full rounded-xl border border-red-900/50 py-2 text-sm text-red-400 transition hover:bg-red-950/40"
          >
            Remove from {currentLocation.type === "saved" ? "Saved" : currentLocation.collection.name}
          </button>
        )}
      </div>
    </div>
  );
}
