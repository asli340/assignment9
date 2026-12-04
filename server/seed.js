import mongoose from "mongoose";
import bcrypt from "bcrypt";
import User from "./models/User.js";
import Author from "./models/Author.js";
import Book from "./models/Book.js";

const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/readinglist";
const SEED_PASSWORD = process.env.SEED_PASSWORD;
const BCRYPT_ROUNDS = 12;

async function seed() {
  if (!SEED_PASSWORD || SEED_PASSWORD.length < 8) {
    console.error(
      "SEED_PASSWORD environment variable is required and must be at least 8 characters."
    );
    process.exit(1);
  }

  try {
    await mongoose.connect(MONGODB_URI);
    await Promise.all([User.init(), Author.init(), Book.init()]);

    await Promise.all([
      Book.deleteMany({}),
      Author.deleteMany({}),
      User.deleteMany({}),
    ]);

    const passwordHash = await bcrypt.hash(SEED_PASSWORD, BCRYPT_ROUNDS);

    const [alice, bob] = await User.insertMany([
      { email: "alice@example.com", passwordHash, role: "user" },
      { email: "bob@example.com", passwordHash, role: "user" },
    ]);

    const authors = await Author.insertMany([
      { name: "Frank Herbert", born: 1920 },
      { name: "Ursula K. Le Guin", born: 1929 },
      { name: "Isaac Asimov", born: 1920 },
      { name: "Yuval Noah Harari", born: 1976 },
      { name: "Andy Weir", born: 1972 },
    ]);

    const byName = Object.fromEntries(authors.map((a) => [a.name, a._id]));

    await Book.insertMany([
      {
        owner: alice._id,
        title: "Dune",
        author: byName["Frank Herbert"],
        year: 1965,
        genre: "fantasy",
        read: true,
        rating: 5,
        tags: ["classic", "space", "desert"],
      },
      {
        owner: alice._id,
        title: "Dune Messiah",
        author: byName["Frank Herbert"],
        year: 1969,
        genre: "fantasy",
        read: true,
        rating: 4,
        tags: ["sequel", "classic"],
      },
      {
        owner: alice._id,
        title: "The Left Hand of Darkness",
        author: byName["Ursula K. Le Guin"],
        year: 1969,
        genre: "fiction",
        read: true,
        rating: 5,
        tags: ["hugo-winner", "classic"],
      },
      {
        owner: alice._id,
        title: "The Dispossessed",
        author: byName["Ursula K. Le Guin"],
        year: 1974,
        genre: "fiction",
        read: false,
        rating: null,
        tags: ["philosophy", "sci-fi"],
      },
      {
        owner: bob._id,
        title: "Foundation",
        author: byName["Isaac Asimov"],
        year: 1951,
        genre: "science",
        read: true,
        rating: 5,
        tags: ["classic", "galactic"],
      },
      {
        owner: bob._id,
        title: "I, Robot",
        author: byName["Isaac Asimov"],
        year: 1950,
        genre: "science",
        read: false,
        rating: null,
        tags: ["robots", "short-stories"],
      },
      {
        owner: bob._id,
        title: "Sapiens",
        author: byName["Yuval Noah Harari"],
        year: 2011,
        genre: "history",
        read: true,
        rating: 4,
        tags: ["anthropology", "bestseller"],
      },
      {
        owner: bob._id,
        title: "Homo Deus",
        author: byName["Yuval Noah Harari"],
        year: 2015,
        genre: "non-fiction",
        read: false,
        rating: null,
        tags: ["future"],
      },
      {
        owner: bob._id,
        title: "Project Hail Mary",
        author: byName["Andy Weir"],
        year: 2021,
        genre: "fiction",
        read: true,
        rating: 5,
        tags: ["space", "survival"],
      },
    ]);

    console.log("Seed completed: 2 users, 5 authors, and 9 books inserted.");
  } catch (err) {
    console.error("Seed failed:", err);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seed();
