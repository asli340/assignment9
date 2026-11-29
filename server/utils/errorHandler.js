import mongoose from "mongoose";

export function isValidId(id) {
  return mongoose.Types.ObjectId.isValid(id) && String(new mongoose.Types.ObjectId(id)) === String(id);
}

export function handleDbError(err, res, next) {
  if (err instanceof mongoose.Error.ValidationError) {
    const details = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      error: "Validation failed",
      details,
    });
  }

  if (err instanceof mongoose.Error.CastError) {
    return res.status(400).json({
      error: `Invalid value for ${err.path}`,
    });
  }

  if (err && err.code === 11000) {
    const fields = Object.keys(err.keyPattern || {});
    const target = fields.length > 0 ? fields.join(" and ") : "resource";
    return res.status(409).json({
      error: `Duplicate ${target}: a record with this value already exists`,
    });
  }

  return next(err);
}
