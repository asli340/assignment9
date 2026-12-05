import { Router } from "express";
import Author from "../models/Author.js";
import Book from "../models/Book.js";
import { authenticate } from "../middleware/auth.js";
import { handleDbError, isValidId } from "../utils/errorHandler.js";

const router = Router();

const ALLOWED_SORT_FIELDS = ["title", "year", "rating", "createdAt"];
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 100;

function getSingleParam(query, key) {
  if (!(key in query)) {
    return { present: false };
  }
  const raw = query[key];
  if (typeof raw !== "string") {
    return { present: true, invalid: true };
  }
  return { present: true, invalid: false, value: raw };
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function canAccessBook(book, user) {
  if (!book || !user) return false;
  if (user.role === "admin") return true;
  const ownerId =
    book.owner && typeof book.owner === "object" && book.owner._id
      ? book.owner._id.toString()
      : book.owner?.toString();
  return ownerId === user._id.toString();
}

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

router.use(authenticate);

router.get("/", async (req, res, next) => {
  try {
    const filter = {};

    if (req.user.role === "admin") {
      const ownerParam = getSingleParam(req.query, "owner");
      if (ownerParam.present) {
        if (ownerParam.invalid || !isValidId(ownerParam.value)) {
          return res.status(400).json({
            error: "Invalid owner parameter. Must be a valid user id",
          });
        }
        filter.owner = ownerParam.value;
      }
    } else {
      filter.owner = req.user._id;
    }

    const readParam = getSingleParam(req.query, "read");
    if (readParam.present) {
      if (readParam.invalid || (readParam.value !== "true" && readParam.value !== "false")) {
        return res.status(400).json({
          error: "Invalid read parameter. Must be 'true' or 'false'",
        });
      }
      filter.read = readParam.value === "true";
    }

    const genreParam = getSingleParam(req.query, "genre");
    if (genreParam.present) {
      if (genreParam.invalid || genreParam.value.trim().length === 0) {
        return res.status(400).json({ error: "Invalid genre parameter" });
      }
      filter.genre = genreParam.value.trim();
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
        return res.status(400).json({ error: "Invalid tag parameter" });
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

    let orderDir = sortField === "createdAt" ? -1 : 1;
    const orderParam = getSingleParam(req.query, "order");
    if (orderParam.present) {
      if (orderParam.invalid || (orderParam.value !== "asc" && orderParam.value !== "desc")) {
        return res.status(400).json({
          error: "Invalid order parameter. Must be 'asc' or 'desc'",
        });
      }
      orderDir = orderParam.value === "asc" ? 1 : -1;
    }

    let limit = DEFAULT_LIMIT;
    const limitParam = getSingleParam(req.query, "limit");
    if (limitParam.present) {
      const parsedLimit = Number(limitParam.value);
      if (
        limitParam.invalid ||
        !Number.isInteger(parsedLimit) ||
        parsedLimit < 1 ||
        parsedLimit > MAX_LIMIT
      ) {
        return res.status(400).json({
          error: `Invalid limit parameter. Must be an integer between 1 and ${MAX_LIMIT}`,
        });
      }
      limit = parsedLimit;
    }

    let page = 1;
    const pageParam = getSingleParam(req.query, "page");
    if (pageParam.present) {
      const parsedPage = Number(pageParam.value);
      if (pageParam.invalid || !Number.isInteger(parsedPage) || parsedPage < 1) {
        return res.status(400).json({
          error: "Invalid page parameter. Must be an integer >= 1",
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
        .populate("author", "name")
        .populate("owner", "email role"),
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

    const book = await Book.findById(id)
      .populate("author", "name")
      .populate("owner", "email role");
    if (!book || !canAccessBook(book, req.user)) {
      return res.status(404).json({ error: "Book not found" });
    }

    return res.status(200).json(book);
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const payload = { ...req.body };
    delete payload.id;
    delete payload._id;
    delete payload.owner;

    const authorCheck = await verifyAuthorExists(payload.author);
    if (!authorCheck.ok) {
      return res.status(400).json({ error: authorCheck.message });
    }

    const book = await Book.create({
      ...payload,
      owner: req.user._id,
    });
    await book.populate("author", "name");
    await book.populate("owner", "email role");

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
    if (!book || !canAccessBook(book, req.user)) {
      return res.status(404).json({ error: "Book not found" });
    }

    const payload = { ...req.body };
    delete payload.id;
    delete payload._id;
    delete payload.owner;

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
    await book.populate("owner", "email role");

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
    if (!book || !canAccessBook(book, req.user)) {
      return res.status(404).json({ error: "Book not found" });
    }

    const updates = { ...req.body };
    delete updates.id;
    delete updates._id;
    delete updates.owner;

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
    await book.populate("owner", "email role");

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

    const book = await Book.findById(id);
    if (!book || !canAccessBook(book, req.user)) {
      return res.status(404).json({ error: "Book not found" });
    }

    await book.deleteOne();
    return res.status(204).send();
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

export default router;
