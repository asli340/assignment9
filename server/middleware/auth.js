import jwt from "jsonwebtoken";
import User from "../models/User.js";

function sendUnauthorized(res, message = "Authentication required") {
  return res
    .status(401)
    .set("WWW-Authenticate", "Bearer")
    .json({ error: message });
}

export async function authenticate(req, res, next) {
  const authHeader = req.get("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return sendUnauthorized(res, "Missing or malformed Authorization header");
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return sendUnauthorized(res, "Missing bearer token");
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.sub);
    if (!user) {
      return sendUnauthorized(res, "User no longer exists");
    }

    req.user = user;
    return next();
  } catch (err) {
    if (
      err instanceof jwt.JsonWebTokenError ||
      err instanceof jwt.TokenExpiredError ||
      err instanceof jwt.NotBeforeError
    ) {
      return sendUnauthorized(res, "Invalid or expired token");
    }
    return next(err);
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return sendUnauthorized(res, "Authentication required");
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: "Insufficient permissions" });
    }
    return next();
  };
}
