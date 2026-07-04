import { prisma } from "@/utils/prisma.js";

export async function getFeed(userId: string | undefined, page: number, pageSize: number) {
  const [items, total] = await prisma.$transaction([
    prisma.post.findMany({
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        author: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
        _count: { select: { likes: true, comments: true } },
      },
    }),
    prisma.post.count(),
  ]);

  if (!userId) return { items: items.map((p) => ({ ...p, saveLocation: null })), total, page, pageSize };

  // Annotate each post with where (if anywhere) the current user has saved it.
  const postIds = items.map((p) => p.id);
  const [savedRows, collectionRows] = await Promise.all([
    prisma.savedItem.findMany({ where: { userId, postId: { in: postIds } } }),
    prisma.collectionItem.findMany({
      where: { postId: { in: postIds }, collection: { userId } },
      include: { collection: true },
    }),
  ]);
  const savedSet = new Set(savedRows.map((r) => r.postId));
  const collectionMap = new Map(collectionRows.map((r) => [r.postId, r.collection]));

  const annotated = items.map((p) => ({
    ...p,
    saveLocation: savedSet.has(p.id)
      ? { type: "saved" as const }
      : collectionMap.has(p.id)
        ? { type: "collection" as const, collection: collectionMap.get(p.id) }
        : null,
  }));

  return { items: annotated, total, page, pageSize };
}
