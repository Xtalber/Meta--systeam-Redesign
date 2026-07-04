import { useState } from "react";
import { Bookmark, Heart, MessageCircle, FolderOpen } from "lucide-react";
import type { Post } from "@/types";
import SaveMenu from "@/components/SaveMenu";

interface Props {
  post: Post;
  onChanged?: () => void;
}

export default function PostCard({ post, onChanged }: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const loc = post.saveLocation;

  return (
    <div className="group animate-fade-in overflow-hidden rounded-2xl border border-neutral-800 bg-neutral-900 transition hover:border-neutral-700">
      <div className="relative aspect-square overflow-hidden bg-neutral-800">
        <img src={post.imageUrl} alt={post.caption ?? "post"} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" loading="lazy" />
        <button
          onClick={() => setMenuOpen(true)}
          className={`absolute right-2 top-2 grid h-9 w-9 place-items-center rounded-full backdrop-blur-md transition ${
            loc ? "bg-accent text-white" : "bg-black/50 text-white hover:bg-black/70"
          }`}
          title="Save"
        >
          <Bookmark size={17} className={loc ? "fill-current" : ""} />
        </button>

        {loc?.type === "collection" && (
          <div className="absolute bottom-2 left-2 flex items-center gap-1 rounded-full bg-black/60 px-2 py-1 text-xs text-white backdrop-blur-md">
            <FolderOpen size={12} /> {loc.collection.name}
          </div>
        )}
      </div>

      <div className="p-3">
        <div className="mb-1.5 flex items-center gap-2">
          <img src={post.author.avatarUrl ?? undefined} className="h-6 w-6 rounded-full bg-neutral-700 object-cover" alt="" />
          <span className="truncate text-sm font-medium text-neutral-200">{post.author.displayName}</span>
        </div>
        {post.caption && <p className="line-clamp-2 text-sm text-neutral-400">{post.caption}</p>}
        <div className="mt-2 flex items-center gap-4 text-xs text-neutral-500">
          <span className="flex items-center gap-1">
            <Heart size={14} /> {post._count.likes}
          </span>
          <span className="flex items-center gap-1">
            <MessageCircle size={14} /> {post._count.comments}
          </span>
        </div>
      </div>

      {menuOpen && (
        <SaveMenu
          post={post}
          onClose={() => setMenuOpen(false)}
          onChanged={() => onChanged?.()}
        />
      )}
    </div>
  );
}
