export interface User {
  id: string;
  email: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  bio: string | null;
}

export interface Post {
  id: string;
  authorId: string;
  imageUrl: string;
  caption: string | null;
  createdAt: string;
  author: { id: string; username: string; displayName: string; avatarUrl: string | null };
  _count: { likes: number; comments: number };
  saveLocation?: { type: "saved" } | { type: "collection"; collection: Collection } | null;
}

export interface Collection {
  id: string;
  userId: string;
  name: string;
  coverUrl: string | null;
  createdAt: string;
  updatedAt: string;
  _count?: { items: number };
  items?: { post: Post }[];
}

export interface SavedItem {
  id: string;
  userId: string;
  postId: string;
  createdAt: string;
  post: Post;
}

export interface CollectionItem {
  id: string;
  collectionId: string;
  postId: string;
  createdAt: string;
  post: Post;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}
