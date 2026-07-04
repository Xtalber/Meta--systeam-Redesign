import { useFeed } from "@/hooks/useApi";
import PostCard from "@/components/PostCard";

export default function Feed() {
  const { data, loading, error, refresh } = useFeed();

  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      <h1 className="mb-4 text-xl font-semibold">For you</h1>
      {loading && <p className="text-neutral-500">Loading feed...</p>}
      {error && <p className="text-red-400">{error}</p>}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
        {data?.items.map((post) => (
          <PostCard key={post.id} post={post} onChanged={refresh} />
        ))}
      </div>
      {data && data.items.length === 0 && <p className="text-neutral-500">No posts yet.</p>}
    </div>
  );
}
