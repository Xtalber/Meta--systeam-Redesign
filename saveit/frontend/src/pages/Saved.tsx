import { useSaved } from "@/hooks/useApi";
import PostCard from "@/components/PostCard";
import { Bookmark } from "lucide-react";

export default function Saved() {
  const { data, loading, refresh } = useSaved();

  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      <h1 className="mb-4 flex items-center gap-2 text-xl font-semibold">
        <Bookmark size={20} className="text-accent" /> Saved
      </h1>
      {loading && <p className="text-neutral-500">Loading...</p>}
      {data && data.items.length === 0 && <p className="text-neutral-500">Nothing saved yet. Tap the bookmark icon on a post to save it.</p>}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
        {data?.items.map((item) => (
          <PostCard key={item.id} post={{ ...item.post, saveLocation: { type: "saved" } }} onChanged={refresh} />
        ))}
      </div>
    </div>
  );
}
