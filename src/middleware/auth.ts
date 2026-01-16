import { Response, NextFunction } from "express";
import { verifyToken } from "../services/auth.service";
import { AuthenticatedRequest, User } from "../types";

export function getUserFromRequest(req: AuthenticatedRequest): User | null {
  const token = req.cookies?.token;
  if (!token) return null;
  return verifyToken(token);
}

export function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const user = getUserFromRequest(req);
  if (!user) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  req.user = user;
  next();
}

export function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const user = getUserFromRequest(req);
  if (!user) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  if (user.role !== "admin") {
    res.status(403).json({ error: "Admin access required" });
    return;
  }
  req.user = user;
  next();
}
