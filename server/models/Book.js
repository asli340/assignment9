import mongoose from "mongoose";
import { applyToJSON } from "./toJSON.js";

const CURRENT_YEAR = new Date().getFullYear();

export const ALLOWED_GENRES = [
  "fiction",
  "non-fiction",
  "science",
  "history",
  "fantasy",
  "other",
];

const bookSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Owner is required"],
      index: true,
    },
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      minlength: [1, "Title must be at least 1 character"],
      maxlength: [100, "Title must be at most 100 characters"],
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Author",
      required: [true, "Author is required"],
    },
    year: {
      type: Number,
      required: [true, "Year is required"],
      validate: {
        validator(val) {
          return Number.isInteger(val) && val >= 1000 && val <= CURRENT_YEAR;
        },
        message: `Year must be an integer between 1000 and ${CURRENT_YEAR}`,
      },
    },
    genre: {
      type: String,
      enum: {
        values: ALLOWED_GENRES,
        message: `Genre must be one of: ${ALLOWED_GENRES.join(", ")}`,
      },
      default: "other",
    },
    read: {
      type: Boolean,
      default: false,
    },
    rating: {
      type: Number,
      default: null,
      validate: [
        {
          validator(val) {
            if (val === null || val === undefined) return true;
            return Number.isInteger(val) && val >= 1 && val <= 5;
          },
          message: "Rating must be null or an integer between 1 and 5",
        },
        {
          validator(val) {
            if (val === null || val === undefined) return true;
            return this.read === true;
          },
          message: "Rating can only be set when read is true",
        },
      ],
    },
    tags: {
      type: [
        {
          type: String,
          trim: true,
          lowercase: true,
          minlength: [1, "Each tag must be at least 1 character"],
          maxlength: [20, "Each tag must be at most 20 characters"],
        },
      ],
      default: [],
      validate: {
        validator(arr) {
          return Array.isArray(arr) && arr.length <= 5;
        },
        message: "A book can have at most 5 tags",
      },
    },
  },
  {
    timestamps: true,
    strict: true,
  }
);

bookSchema.index(
  { owner: 1, author: 1, title: 1 },
  {
    unique: true,
    collation: { locale: "en", strength: 2 },
  }
);

applyToJSON(bookSchema);

const Book = mongoose.model("Book", bookSchema);

export default Book;
