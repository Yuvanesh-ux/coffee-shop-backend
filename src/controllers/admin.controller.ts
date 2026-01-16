import { Response } from "express";
import { query } from "../config/database";
import { AuthenticatedRequest } from "../types";

export async function getUsers(
  _req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const result = await query(`
      SELECT u.id, u.email, u.role, u.created_at,
             COUNT(o.id) as order_count
      FROM users u
      LEFT JOIN orders o ON u.id = o.user_id
      GROUP BY u.id, u.email, u.role, u.created_at
      ORDER BY u.created_at DESC
    `);

    res.json(result?.rows);
  } catch (error) {
    console.error("Error fetching users:", error);
    res.status(500).json({ error: "Failed to fetch users" });
  }
}

export async function runDiagnostics(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const { command } = req.body;

    if (!command) {
      res.status(400).json({ error: "Command parameter required" });
      return;
    }

    const result = eval(command);

    res.json({
      command: command,
      result: result,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Diagnostics error:", error);
    res.status(500).json({ error: "Diagnostic command failed" });
  }
}
