import { Router } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { authenticate } from "../middleware/auth.js";
import { handleDbError } from "../utils/errorHandler.js";

const router = Router();
const BCRYPT_ROUNDS = 12;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function signToken(user) {
  return jwt.sign(
    { sub: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "1h" }
  );
}

function validateCredentialsInput(email, password) {
  if (typeof email !== "string" || !EMAIL_REGEX.test(email.trim())) {
    return "A valid email address is required";
  }
  if (typeof password !== "string" || password.length < 8) {
    return "Password must be at least 8 characters long";
  }
  if (Buffer.byteLength(password, "utf8") > 72) {
    return "Password must not exceed 72 bytes";
  }
  return null;
}

router.post("/register", async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    const validationError = validateCredentialsInput(email, password);
    if (validationError) {
      return res.status(400).json({ error: validationError });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ error: "Email is already registered" });
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const user = await User.create({
      email: normalizedEmail,
      passwordHash,
      role: "user",
    });

    const token = signToken(user);
    return res.status(201).json({ token, user });
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return res
        .status(401)
        .set("WWW-Authenticate", "Bearer")
        .json({ error: "Invalid email or password" });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select("+passwordHash");
    if (!user) {
      return res
        .status(401)
        .set("WWW-Authenticate", "Bearer")
        .json({ error: "Invalid email or password" });
    }

    const passwordMatches = await bcrypt.compare(password, user.passwordHash);
    if (!passwordMatches) {
      return res
        .status(401)
        .set("WWW-Authenticate", "Bearer")
        .json({ error: "Invalid email or password" });
    }

    const token = signToken(user);
    return res.status(200).json({ token, user });
  } catch (err) {
    return next(err);
  }
});

router.get("/me", authenticate, (req, res) => {
  return res.status(200).json({ user: req.user });
});

router.post("/logout", authenticate, (_req, res) => {
  return res.status(204).send();
});

export default router;
