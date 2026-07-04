import "dotenv/config";
import { faker } from "@faker-js/faker";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const USER_COUNT = 20;
const POST_COUNT = 500;
const DEMO_PASSWORD = "Password123!"; // same for every seeded user, for easy local login

function randomInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(arr: T[]): T {
  return arr[randomInt(0, arr.length - 1)];
}

async function main() {
  console.log("🧹 Clearing existing data...");
  await prisma.collectionItem.deleteMany();
  await prisma.collection.deleteMany();
  await prisma.savedItem.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.like.deleteMany();
  await prisma.post.deleteMany();
  await prisma.user.deleteMany();

  console.log(`👤 Creating ${USER_COUNT} users...`);
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const users = await Promise.all(
    Array.from({ length: USER_COUNT }).map(async (_, i) => {
      const displayName = faker.person.fullName();
      const username = faker.internet.username({ firstName: displayName.split(" ")[0] }).toLowerCase().slice(0, 28) + i;
      return prisma.user.create({
        data: {
          email: faker.internet.email({ provider: "saveit.dev" }).toLowerCase(),
          username,
          displayName,
          avatarUrl: faker.image.avatarGitHub(),
          bio: faker.person.bio(),
          passwordHash,
          createdAt: faker.date.past({ years: 2 }),
        },
      });
    }),
  );

  console.log(`🖼  Creating ${POST_COUNT} posts...`);
  const posts = [];
  for (let i = 0; i < POST_COUNT; i++) {
    const author = pick(users);
    const post = await prisma.post.create({
      data: {
        authorId: author.id,
        imageUrl: `https://picsum.photos/seed/saveit-${i}/800/800`,
        caption: faker.lorem.sentence({ min: 4, max: 18 }),
        createdAt: faker.date.past({ years: 1 }),
      },
    });
    posts.push(post);
  }

  console.log("❤️  Creating likes & comments...");
  const likeData: { userId: string; postId: string }[] = [];
  const seenLikePairs = new Set<string>();
  for (const post of posts) {
    const likeCount = randomInt(0, 12);
    const likers = faker.helpers.arrayElements(users, likeCount);
    for (const liker of likers) {
      const key = `${liker.id}:${post.id}`;
      if (seenLikePairs.has(key)) continue;
      seenLikePairs.add(key);
      likeData.push({ userId: liker.id, postId: post.id });
    }
  }
  await prisma.like.createMany({ data: likeData });

  const commentData: { userId: string; postId: string; body: string }[] = [];
  for (const post of posts) {
    const commentCount = randomInt(0, 5);
    for (let c = 0; c < commentCount; c++) {
      commentData.push({ userId: pick(users).id, postId: post.id, body: faker.lorem.sentence({ min: 3, max: 12 }) });
    }
  }
  await prisma.comment.createMany({ data: commentData });

  console.log("📁 Creating collections...");
  const collectionNames = ["Travel", "Recipes", "Workout Ideas", "Home Decor", "Funny", "Inspiration", "Tech", "Outfits"];
  const collectionsByUser = new Map<string, { id: string }[]>();
  for (const user of users) {
    const count = randomInt(1, 5);
    const names = faker.helpers.arrayElements(collectionNames, count);
    const collections = [];
    for (const name of names) {
      collections.push(await prisma.collection.create({ data: { userId: user.id, name } }));
    }
    collectionsByUser.set(user.id, collections);
  }

  console.log("🔖 Distributing saved items & collection items (respecting the no-duplicate invariant)...");
  // For each user, pick a random subset of posts and assign EACH ONE to exactly one
  // location: either SavedItem OR a single CollectionItem — never both.
  for (const user of users) {
    const userCollections = collectionsByUser.get(user.id) ?? [];
    const savedPoolSize = randomInt(5, 25);
    const candidatePosts = faker.helpers.arrayElements(posts, savedPoolSize);

    for (const post of candidatePosts) {
      const goesToCollection = userCollections.length > 0 && Math.random() < 0.6;
      if (goesToCollection) {
        const collection = pick(userCollections);
        await prisma.collectionItem
          .create({ data: { collectionId: collection.id, postId: post.id } })
          .catch(() => {}); // ignore rare unique-constraint collisions from random overlap
      } else {
        await prisma.savedItem
          .create({ data: { userId: user.id, postId: post.id } })
          .catch(() => {});
      }
    }
  }

  console.log("✅ Seed complete.");
  console.log(`   Users: ${users.length} | Posts: ${posts.length}`);
  console.log(`   Demo login: any seeded user's email, password: "${DEMO_PASSWORD}"`);
  console.log(`   Example: ${users[0].email}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
