import cors from "cors";
import express from "express";
import mongoose from "mongoose";
import Author from "./models/Author.js";
import Book from "./models/Book.js";
import User from "./models/User.js";
import { authenticate } from "./middleware/auth.js";
import authRouter from "./routes/auth.js";
import authorsRouter from "./routes/authors.js";
import booksRouter from "./routes/books.js";

const PORT = Number(process.env.PORT) || 3000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";
const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/readinglist";
const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET || JWT_SECRET.length < 32) {
  console.error(
    "Fatal: JWT_SECRET environment variable must be set and at least 32 characters long."
  );
  process.exit(1);
}

const app = express();

app.use(
  cors({
    origin: CLIENT_ORIGIN,
    allowedHeaders: ["Content-Type", "Authorization"],
    exposedHeaders: ["X-Total-Count", "Location", "WWW-Authenticate"],
  })
);

app.use(express.json());

app.use((err, _req, res, next) => {
  if (err && err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Malformed JSON in request body" });
  }
  return next(err);
});

app.get("/api/health", (_req, res) => {
  return res.status(200).json({ status: "ok" });
});

app.get("/api/stats", authenticate, async (req, res, next) => {
  try {
    const matchStage =
      req.user.role === "admin" ? {} : { owner: req.user._id };

    const [result] = await Book.aggregate([
      { $match: matchStage },
      {
        $facet: {
          totals: [
            {
              $group: {
                _id: null,
                total: { $sum: 1 },
                read: { $sum: { $cond: ["$read", 1, 0] } },
                unread: { $sum: { $cond: ["$read", 0, 1] } },
                averageRating: { $avg: "$rating" },
              },
            },
          ],
          genres: [
            {
              $group: {
                _id: "$genre",
                count: { $sum: 1 },
              },
            },
            { $sort: { _id: 1 } },
          ],
        },
      },
    ]);

    const totals = result?.totals?.[0] || {
      total: 0,
      read: 0,
      unread: 0,
      averageRating: null,
    };

    const byGenre = {};
    for (const g of result?.genres || []) {
      byGenre[g._id] = g.count;
    }

    const averageRating =
      totals.averageRating === null || totals.averageRating === undefined
        ? null
        : Math.round(totals.averageRating * 100) / 100;

    return res.status(200).json({
      total: totals.total,
      read: totals.read,
      unread: totals.unread,
      averageRating,
      byGenre,
    });
  } catch (err) {
    return next(err);
  }
});

app.use("/api/auth", authRouter);
app.use("/api/authors", authorsRouter);
app.use("/api/books", booksRouter);

app.use("/api", (_req, res) => {
  return res.status(404).json({ error: "Not found" });
});

app.use((err, _req, res, _next) => {
  console.error("Unhandled server error:", err);
  return res.status(500).json({ error: "Something went wrong" });
});

async function start() {
  try {
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
    });
    await Promise.all([User.init(), Author.init(), Book.init()]);

    app.listen(PORT, () => {
      console.log(`Server listening on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("Failed to connect to MongoDB:", err.message);
    process.exit(1);
  }
}

start();
