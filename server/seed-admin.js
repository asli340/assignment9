import mongoose from "mongoose";
import bcrypt from "bcrypt";
import User from "./models/User.js";

const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/readinglist";
const ADMIN_EMAIL = process.env.ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const BCRYPT_ROUNDS = 12;

async function seedAdmin() {
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 8) {
    console.error(
      "ADMIN_EMAIL and ADMIN_PASSWORD (min 8 chars) environment variables are required."
    );
    process.exit(1);
  }

  try {
    await mongoose.connect(MONGODB_URI);
    await User.init();

    const normalizedEmail = ADMIN_EMAIL.trim().toLowerCase();
    const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, BCRYPT_ROUNDS);

    const admin = await User.findOneAndUpdate(
      { email: normalizedEmail },
      { $set: { email: normalizedEmail, passwordHash, role: "admin" } },
      { upsert: true, new: true, runValidators: true }
    );

    console.log(`Admin user ensured: ${admin.email} (${admin.id})`);
  } catch (err) {
    console.error("Seed admin failed:", err);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedAdmin();
