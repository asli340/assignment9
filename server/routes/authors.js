import { Router } from "express";
import Author from "../models/Author.js";
import Book from "../models/Book.js";
import { authenticate, requireRole } from "../middleware/auth.js";
import { handleDbError, isValidId } from "../utils/errorHandler.js";

const router = Router();

router.get("/", async (_req, res, next) => {
  try {
    const authors = await Author.find().sort({ name: 1 });
    return res.status(200).json(authors);
  } catch (err) {
    return next(err);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ error: "Invalid author id" });
    }

    const author = await Author.findById(id);
    if (!author) {
      return res.status(404).json({ error: "Author not found" });
    }

    return res.status(200).json(author);
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

router.post("/", authenticate, requireRole("admin"), async (req, res, next) => {
  try {
    const payload = { ...req.body };
    delete payload.id;
    delete payload._id;

    const author = await Author.create(payload);
    return res
      .status(201)
      .location(`/api/authors/${author.id}`)
      .json(author);
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

router.patch(
  "/:id",
  authenticate,
  requireRole("admin"),
  async (req, res, next) => {
    try {
      const { id } = req.params;
      if (!isValidId(id)) {
        return res.status(400).json({ error: "Invalid author id" });
      }

      const author = await Author.findById(id);
      if (!author) {
        return res.status(404).json({ error: "Author not found" });
      }

      const updates = { ...req.body };
      delete updates.id;
      delete updates._id;

      if ("name" in updates) author.name = updates.name;
      if ("born" in updates) author.born = updates.born;

      await author.save();
      return res.status(200).json(author);
    } catch (err) {
      return handleDbError(err, res, next);
    }
  }
);

router.delete(
  "/:id",
  authenticate,
  requireRole("admin"),
  async (req, res, next) => {
    try {
      const { id } = req.params;
      if (!isValidId(id)) {
        return res.status(400).json({ error: "Invalid author id" });
      }

      const author = await Author.findById(id);
      if (!author) {
        return res.status(404).json({ error: "Author not found" });
      }

      const bookCount = await Book.countDocuments({ author: id });
      if (bookCount > 0) {
        return res.status(409).json({
          error: "Cannot delete author who still has books",
        });
      }

      await author.deleteOne();
      return res.status(204).send();
    } catch (err) {
      return handleDbError(err, res, next);
    }
  }
);

export default router;
