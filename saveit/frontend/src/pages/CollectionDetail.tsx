import { useParams, Link } from "react-router-dom";
import { ArrowLeft, FolderOpen } from "lucide-react";
import { useCollection } from "@/hooks/useApi";
import PostCard from "@/components/PostCard";

export default function CollectionDetail() {
  const { id } = useParams<{ id: string }>();
  const { data, loading, refresh } = useCollection(id);

  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      <Link to="/collections" className="mb-4 inline-flex items-center gap-1 text-sm text-neutral-400 hover:text-white">
        <ArrowLeft size={16} /> All collections
      </Link>

      {loading && <p className="text-neutral-500">Loading...</p>}

      {data && (
        <>
          <h1 className="mb-4 flex items-center gap-2 text-xl font-semibold">
            <FolderOpen size={20} className="text-accent" /> {data.collection.name}
            <span className="text-sm font-normal text-neutral-500">({data.total} items)</span>
          </h1>

          {data.items.length === 0 && <p className="text-neutral-500">This collection is empty.</p>}

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
            {data.items.map((item) => (
              <PostCard
                key={item.id}
                post={{ ...item.post, saveLocation: { type: "collection", collection: data.collection } }}
                onChanged={refresh}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
