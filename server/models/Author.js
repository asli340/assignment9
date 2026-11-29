import mongoose from "mongoose";
import { applyToJSON } from "./toJSON.js";

const CURRENT_YEAR = new Date().getFullYear();

const authorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Author name is required"],
      trim: true,
      minlength: [1, "Author name must be at least 1 character"],
      maxlength: [100, "Author name must be at most 100 characters"],
      unique: true,
    },
    born: {
      type: Number,
      validate: {
        validator(val) {
          if (val === null || val === undefined) return true;
          return Number.isInteger(val) && val >= 1000 && val <= CURRENT_YEAR;
        },
        message: `Born year must be an integer between 1000 and ${CURRENT_YEAR}`,
      },
    },
  },
  {
    timestamps: true,
    strict: true,
  }
);

applyToJSON(authorSchema);

const Author = mongoose.model("Author", authorSchema);

export default Author;
