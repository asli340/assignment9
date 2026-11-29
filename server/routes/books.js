import { Router } from "express";
import Author from "../models/Author.js";
import Book, { ALLOWED_GENRES } from "../models/Book.js";
import { handleDbError, isValidId } from "../utils/errorHandler.js";

const router = Router();

const ALLOWED_SORT_FIELDS = ["title", "year", "rating", "createdAt"];
const ALLOWED_ORDERS = ["asc", "desc"];

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function getSingleParam(query, key) {
  const val = query[key];
  if (val === undefined) return { present: false, value: undefined };
  if (Array.isArray(val) || typeof val !== "string") {
    return { present: true, invalid: true };
  }
  return { present: true, value: val };
}

router.get("/", async (req, res, next) => {
  try {
    const allowedKeys = new Set([
      "genre",
      "read",
      "author",
      "tag",
      "q",
      "sort",
      "order",
      "limit",
      "page",
    ]);

    for (const key of Object.keys(req.query)) {
      if (!allowedKeys.has(key)) {
        return res.status(400).json({ error: `Unknown query parameter: ${key}` });
      }
    }

    const filter = {};

    const genreParam = getSingleParam(req.query, "genre");
    if (genreParam.present) {
      if (genreParam.invalid || !ALLOWED_GENRES.includes(genreParam.value)) {
        return res.status(400).json({
          error: `Invalid genre. Must be one of: ${ALLOWED_GENRES.join(", ")}`,
        });
      }
      filter.genre = genreParam.value;
    }

    const readParam = getSingleParam(req.query, "read");
    if (readParam.present) {
      if (
        readParam.invalid ||
        (readParam.value !== "true" && readParam.value !== "false")
      ) {
        return res.status(400).json({
          error: "Invalid read parameter. Must be 'true' or 'false'",
        });
      }
      filter.read = readParam.value === "true";
    }

    const authorParam = getSingleParam(req.query, "author");
    if (authorParam.present) {
      if (authorParam.invalid || !isValidId(authorParam.value)) {
        return res.status(400).json({
          error: "Invalid author parameter. Must be a valid author id",
        });
      }
      filter.author = authorParam.value;
    }

    const tagParam = getSingleParam(req.query, "tag");
    if (tagParam.present) {
      if (tagParam.invalid || tagParam.value.trim().length === 0) {
        return res.status(400).json({
          error: "Invalid tag parameter",
        });
      }
      filter.tags = tagParam.value.trim().toLowerCase();
    }

    const qParam = getSingleParam(req.query, "q");
    if (qParam.present) {
      if (qParam.invalid) {
        return res.status(400).json({ error: "Invalid q parameter" });
      }
      const trimmed = qParam.value.trim();
      if (trimmed.length > 0) {
        filter.title = { $regex: escapeRegex(trimmed), $options: "i" };
      }
    }

    let sortField = "createdAt";
    const sortParam = getSingleParam(req.query, "sort");
    if (sortParam.present) {
      if (sortParam.invalid || !ALLOWED_SORT_FIELDS.includes(sortParam.value)) {
        return res.status(400).json({
          error: `Invalid sort field. Must be one of: ${ALLOWED_SORT_FIELDS.join(", ")}`,
        });
      }
      sortField = sortParam.value;
    }

    let orderDir = 1;
    const orderParam = getSingleParam(req.query, "order");
    if (orderParam.present) {
      if (orderParam.invalid || !ALLOWED_ORDERS.includes(orderParam.value)) {
        return res.status(400).json({
          error: "Invalid order parameter. Must be 'asc' or 'desc'",
        });
      }
      orderDir = orderParam.value === "desc" ? -1 : 1;
    }

    let limit = 10;
    const limitParam = getSingleParam(req.query, "limit");
    if (limitParam.present) {
      if (limitParam.invalid || !/^\d+$/.test(limitParam.value)) {
        return res.status(400).json({
          error: "Invalid limit parameter. Must be an integer between 1 and 50",
        });
      }
      const parsedLimit = Number(limitParam.value);
      if (parsedLimit < 1 || parsedLimit > 50) {
        return res.status(400).json({
          error: "Invalid limit parameter. Must be an integer between 1 and 50",
        });
      }
      limit = parsedLimit;
    }

    let page = 1;
    const pageParam = getSingleParam(req.query, "page");
    if (pageParam.present) {
      if (pageParam.invalid || !/^\d+$/.test(pageParam.value)) {
        return res.status(400).json({
          error: "Invalid page parameter. Must be a positive integer",
        });
      }
      const parsedPage = Number(pageParam.value);
      if (parsedPage < 1) {
        return res.status(400).json({
          error: "Invalid page parameter. Must be a positive integer",
        });
      }
      page = parsedPage;
    }

    const skip = (page - 1) * limit;
    const sortSpec = { [sortField]: orderDir, _id: 1 };

    const [books, totalCount] = await Promise.all([
      Book.find(filter)
        .sort(sortSpec)
        .skip(skip)
        .limit(limit)
        .populate("author", "name"),
      Book.countDocuments(filter),
    ]);

    res.set("X-Total-Count", String(totalCount));
    return res.status(200).json(books);
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ error: "Invalid book id" });
    }

    const book = await Book.findById(id).populate("author", "name");
    if (!book) {
      return res.status(404).json({ error: "Book not found" });
    }

    return res.status(200).json(book);
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

async function verifyAuthorExists(authorId) {
  if (authorId === undefined || authorId === null || authorId === "") {
    return { ok: true };
  }
  if (!isValidId(authorId)) {
    return { ok: false, message: "Invalid author id" };
  }
  const exists = await Author.exists({ _id: authorId });
  if (!exists) {
    return { ok: false, message: "Author does not exist" };
  }
  return { ok: true };
}

router.post("/", async (req, res, next) => {
  try {
    const payload = { ...req.body };
    delete payload.id;
    delete payload._id;

    const authorCheck = await verifyAuthorExists(payload.author);
    if (!authorCheck.ok) {
      return res.status(400).json({ error: authorCheck.message });
    }

    const book = await Book.create(payload);
    await book.populate("author", "name");

    return res
      .status(201)
      .location(`/api/books/${book.id}`)
      .json(book);
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

router.put("/:id", async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ error: "Invalid book id" });
    }

    const book = await Book.findById(id);
    if (!book) {
      return res.status(404).json({ error: "Book not found" });
    }

    const payload = { ...req.body };
    delete payload.id;
    delete payload._id;

    const authorCheck = await verifyAuthorExists(payload.author);
    if (!authorCheck.ok) {
      return res.status(400).json({ error: authorCheck.message });
    }

    book.title = payload.title;
    book.author = payload.author;
    book.year = payload.year;
    book.genre = "genre" in payload ? payload.genre : "other";
    book.read = "read" in payload ? payload.read : false;
    book.rating = "rating" in payload ? payload.rating : null;
    book.tags = "tags" in payload ? payload.tags : [];

    await book.save();
    await book.populate("author", "name");

    return res.status(200).json(book);
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

router.patch("/:id", async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ error: "Invalid book id" });
    }

    const book = await Book.findById(id);
    if (!book) {
      return res.status(404).json({ error: "Book not found" });
    }

    const updates = { ...req.body };
    delete updates.id;
    delete updates._id;

    if ("author" in updates) {
      const authorCheck = await verifyAuthorExists(updates.author);
      if (!authorCheck.ok) {
        return res.status(400).json({ error: authorCheck.message });
      }
      book.author = updates.author;
    }

    if ("title" in updates) book.title = updates.title;
    if ("year" in updates) book.year = updates.year;
    if ("genre" in updates) book.genre = updates.genre;
    if ("read" in updates) book.read = updates.read;
    if ("rating" in updates) book.rating = updates.rating;
    if ("tags" in updates) book.tags = updates.tags;

    await book.save();
    await book.populate("author", "name");

    return res.status(200).json(book);
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ error: "Invalid book id" });
    }

    const book = await Book.findByIdAndDelete(id);
    if (!book) {
      return res.status(404).json({ error: "Book not found" });
    }

    return res.status(204).send();
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

export default router;
