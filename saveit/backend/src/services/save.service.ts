import { prisma } from "@/utils/prisma.js";
import { HttpError } from "@/utils/http-error.js";

/**
 * CORE INVARIANT
 * --------------
 * For a given (userId, postId) pair, at most one "save location" may exist at a time:
 *   - a row in SavedItem (general Saved bucket), OR
 *   - a row in CollectionItem within ONE of that user's collections.
 *
 * Every mutation below runs inside a Prisma transaction that first clears any existing
 * location for that (user, post) pair, then writes the new one. This makes "move"
 * operations atomic transfers rather than copy+leave-behind, and guarantees the
 * database can never end up in a state with the same post saved twice for one user.
 */

async function assertPostExists(postId: string) {
  const post = await prisma.post.findUnique({ where: { id: postId }, select: { id: true } });
  if (!post) throw HttpError.notFound("Post not found");
}

async function assertCollectionOwnership(collectionId: string, userId: string) {
  const collection = await prisma.collection.findUnique({ where: { id: collectionId } });
  if (!collection) throw HttpError.notFound("Collection not found");
  if (collection.userId !== userId) throw HttpError.forbidden("You do not own this collection");
  return collection;
}

/** Removes any existing save-location for (userId, postId), inside an active transaction. */
async function clearExistingLocation(tx: typeof prisma, userId: string, postId: string) {
  await tx.savedItem.deleteMany({ where: { userId, postId } });
  await tx.collectionItem.deleteMany({
    where: { postId, collection: { userId } },
  });
}

// ---- Saved (general) ----------------------------------------------------

export async function savePostToSaved(userId: string, postId: string) {
  await assertPostExists(postId);
  return prisma.$transaction(async (tx) => {
    await clearExistingLocation(tx as typeof prisma, userId, postId);
    return tx.savedItem.create({ data: { userId, postId } });
  });
}

export async function removeFromSaved(userId: string, postId: string) {
  const deleted = await prisma.savedItem.deleteMany({ where: { userId, postId } });
  if (deleted.count === 0) throw HttpError.notFound("Saved item not found");
}

export async function listSaved(userId: string, page: number, pageSize: number) {
  const [items, total] = await prisma.$transaction([
    prisma.savedItem.findMany({
      where: { userId },
      include: { post: { include: { author: true, _count: { select: { likes: true, comments: true } } } } },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.savedItem.count({ where: { userId } }),
  ]);
  return { items, total, page, pageSize };
}

// ---- Collections ----------------------------------------------------------

export async function createCollection(userId: string, name: string) {
  const existing = await prisma.collection.findUnique({ where: { userId_name: { userId, name } } });
  if (existing) throw HttpError.conflict("You already have a collection with this name");
  return prisma.collection.create({ data: { userId, name } });
}

export async function renameCollection(userId: string, collectionId: string, name: string) {
  await assertCollectionOwnership(collectionId, userId);
  const clash = await prisma.collection.findUnique({ where: { userId_name: { userId, name } } });
  if (clash && clash.id !== collectionId) throw HttpError.conflict("You already have a collection with this name");
  return prisma.collection.update({ where: { id: collectionId }, data: { name } });
}

export async function deleteCollection(userId: string, collectionId: string) {
  await assertCollectionOwnership(collectionId, userId);
  // Cascading delete removes its CollectionItems too (schema: onDelete: Cascade).
  await prisma.collection.delete({ where: { id: collectionId } });
}

export async function listCollections(userId: string, search?: string) {
  return prisma.collection.findMany({
    where: {
      userId,
      ...(search ? { name: { contains: search, mode: "insensitive" } } : {}),
    },
    include: {
      _count: { select: { items: true } },
      items: { take: 4, orderBy: { createdAt: "desc" }, include: { post: true } }, // cover thumbnails
    },
    orderBy: { updatedAt: "desc" },
  });
}

export async function getCollection(userId: string, collectionId: string, page: number, pageSize: number) {
  const collection = await assertCollectionOwnership(collectionId, userId);
  const [items, total] = await prisma.$transaction([
    prisma.collectionItem.findMany({
      where: { collectionId },
      include: { post: { include: { author: true, _count: { select: { likes: true, comments: true } } } } },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.collectionItem.count({ where: { collectionId } }),
  ]);
  return { collection, items, total, page, pageSize };
}

// ---- Collection items -------------------------------------------------------

export async function addPostToCollection(userId: string, collectionId: string, postId: string) {
  await assertCollectionOwnership(collectionId, userId);
  await assertPostExists(postId);
  return prisma.$transaction(async (tx) => {
    await clearExistingLocation(tx as typeof prisma, userId, postId);
    return tx.collectionItem.create({ data: { collectionId, postId } });
  });
}

export async function removeFromCollection(userId: string, collectionId: string, postId: string) {
  await assertCollectionOwnership(collectionId, userId);
  const deleted = await prisma.collectionItem.deleteMany({ where: { collectionId, postId } });
  if (deleted.count === 0) throw HttpError.notFound("Item not found in this collection");
}

// ---- Cross-bucket moves --------------------------------------------------------

/** Moves a post from wherever it currently lives (Saved or another collection) into a target collection. */
export async function moveToCollection(userId: string, postId: string, targetCollectionId: string) {
  await assertCollectionOwnership(targetCollectionId, userId);
  await assertPostExists(postId);
  return prisma.$transaction(async (tx) => {
    await clearExistingLocation(tx as typeof prisma, userId, postId);
    return tx.collectionItem.create({ data: { collectionId: targetCollectionId, postId } });
  });
}

/** Moves a post from a collection back into the general Saved bucket. */
export async function moveToSaved(userId: string, postId: string) {
  await assertPostExists(postId);
  return prisma.$transaction(async (tx) => {
    await clearExistingLocation(tx as typeof prisma, userId, postId);
    return tx.savedItem.create({ data: { userId, postId } });
  });
}
