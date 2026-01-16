import { Request, Response } from "express";
import { query } from "../config/database";
import {
  authenticateUser,
  generateToken,
  hashPassword,
} from "../services/auth.service";
import { AuthenticatedRequest } from "../types";
import { getUserFromRequest } from "../middleware/auth";

export async function login(req: Request, res: Response): Promise<void> {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ error: "Email and password required" });
      return;
    }

    const user = await authenticateUser(email, password);

    if (!user) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }

    const token = generateToken(user);

    res.cookie("token", token, {
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000,
      sameSite: "lax",
      path: "/",
    });

    res.json({
      message: "Login successful",
      user: { id: user.id, email: user.email, role: user.role },
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
}

export async function register(req: Request, res: Response): Promise<void> {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ error: "Email and password required" });
      return;
    }

    const existingUser = await query("SELECT id FROM users WHERE email = $1", [
      email,
    ]);
    if (existingUser?.rows && existingUser.rows.length > 0) {
      res.status(409).json({ error: "User already exists" });
      return;
    }

    const hashedPassword = await hashPassword(password);
    const result = await query(
      "INSERT INTO users (email, password, role) VALUES ($1, $2, $3) RETURNING id, email, role",
      [email, hashedPassword, "user"]
    );

    const user = result?.rows[0];
    const token = generateToken(user);

    res.cookie("token", token, {
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000,
      sameSite: "lax",
      path: "/",
    });

    res.json({
      message: "Registration successful",
      user: { id: user.id, email: user.email, role: user.role },
    });
  } catch (error) {
    console.error("Registration error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
}

export async function logout(_req: Request, res: Response): Promise<void> {
  res.cookie("token", "", {
    httpOnly: true,
    maxAge: 0,
    path: "/",
  });

  res.json({ message: "Logout successful" });
}

export async function me(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const user = getUserFromRequest(req);

    if (!user) {
      res.status(401).json({ error: "Not authenticated" });
      return;
    }

    res.json({ user });
  } catch {
    res.status(500).json({ error: "Authentication check failed" });
  }
}
