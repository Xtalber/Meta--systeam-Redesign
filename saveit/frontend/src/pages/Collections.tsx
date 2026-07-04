import { useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Search, FolderOpen, Pencil, Trash2 } from "lucide-react";
import { useCollections } from "@/hooks/useApi";
import { api } from "@/lib/api";

export default function Collections() {
  const [query, setQuery] = useState("");
  const { collections, loading, refresh } = useCollections(query);
  const [newName, setNewName] = useState("");

  async function createCollection() {
    const name = newName.trim();
    if (!name) return;
    await api.post("/collections", { name });
    setNewName("");
    refresh();
  }

  async function rename(id: string, current: string) {
    const name = prompt("Rename collection", current);
    if (!name || name === current) return;
    await api.patch(`/collections/${id}`, { name });
    refresh();
  }

  async function remove(id: string, name: string) {
    if (!confirm(`Delete "${name}" and all its items? This cannot be undone.`)) return;
    await api.delete(`/collections/${id}`);
    refresh();
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      <h1 className="mb-4 text-xl font-semibold">Collections</h1>

      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search your collections..."
            className="w-full rounded-lg border border-neutral-700 bg-neutral-900 py-2 pl-9 pr-3 text-sm outline-none focus:border-accent"
          />
        </div>
        <div className="flex gap-2">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && createCollection()}
            placeholder="New collection name"
            className="flex-1 rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm outline-none focus:border-accent sm:w-48"
          />
          <button onClick={createCollection} className="flex items-center gap-1 rounded-lg bg-accent px-3 py-2 text-sm font-medium text-white hover:bg-accent-dark">
            <Plus size={16} /> New
          </button>
        </div>
      </div>

      {loading && <p className="text-neutral-500">Loading...</p>}
      {!loading && collections.length === 0 && <p className="text-neutral-500">No collections found.</p>}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
        {collections.map((c) => (
          <div key={c.id} className="group animate-fade-in overflow-hidden rounded-2xl border border-neutral-800 bg-neutral-900 transition hover:border-neutral-700">
            <Link to={`/collections/${c.id}`} className="block">
              <div className="grid grid-cols-2 gap-0.5 bg-neutral-950 aspect-[2/1]">
                {(c.items ?? []).slice(0, 4).map((it, i) => (
                  <img key={i} src={it.post.imageUrl} className="h-full w-full object-cover" alt="" />
                ))}
                {(!c.items || c.items.length === 0) && (
                  <div className="col-span-2 grid place-items-center text-neutral-600">
                    <FolderOpen size={28} />
                  </div>
                )}
              </div>
            </Link>
            <div className="flex items-center justify-between p-3">
              <Link to={`/collections/${c.id}`} className="truncate font-medium hover:underline">
                {c.name}
              </Link>
              <div className="flex items-center gap-2 text-neutral-400">
                <span className="text-xs">{c._count?.items ?? 0} items</span>
                <button onClick={() => rename(c.id, c.name)} className="rounded p-1 hover:bg-neutral-800 hover:text-white" title="Rename">
                  <Pencil size={14} />
                </button>
                <button onClick={() => remove(c.id, c.name)} className="rounded p-1 hover:bg-red-950 hover:text-red-400" title="Delete">
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
