import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { Collection, Paginated, Post, SavedItem, CollectionItem } from "@/types";

export function useFeed() {
  const [data, setData] = useState<Paginated<Post> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<Paginated<Post>>("/feed", { params: { page: 1, pageSize: 30 } });
      setData(res.data);
    } catch {
      setError("Failed to load feed");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { data, loading, error, refresh };
}

export function useSaved() {
  const [data, setData] = useState<Paginated<SavedItem> | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    const res = await api.get<Paginated<SavedItem>>("/saved", { params: { page: 1, pageSize: 50 } });
    setData(res.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { data, loading, refresh };
}

export function useCollections(search?: string) {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    const res = await api.get<{ collections: Collection[] }>("/collections", { params: search ? { q: search } : {} });
    setCollections(res.data.collections);
    setLoading(false);
  }, [search]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { collections, loading, refresh };
}

export function useCollection(id: string | undefined) {
  const [data, setData] = useState<{ collection: Collection; items: CollectionItem[]; total: number } | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    const res = await api.get(`/collections/${id}`, { params: { page: 1, pageSize: 50 } });
    setData(res.data);
    setLoading(false);
  }, [id]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { data, loading, refresh };
}
