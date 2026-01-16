import { Request, Response } from "express";
import { query } from "../config/database";
import { AuthenticatedRequest } from "../types";
import { getUserFromRequest } from "../middleware/auth";

export async function getReviews(req: Request, res: Response): Promise<void> {
  try {
    const productId = req.query.product_id as string | undefined;

    let sqlQuery = `
      SELECT
        r.id,
        r.product_id,
        r.user_id,
        r.rating,
        r.comment,
        r.created_at,
        u.email as user_email
      FROM reviews r
      JOIN users u ON r.user_id = u.id
    `;

    const params: unknown[] = [];

    if (productId) {
      sqlQuery += " WHERE r.product_id = $1";
      params.push(productId);
    }

    sqlQuery += " ORDER BY r.created_at DESC";

    const result = await query(sqlQuery, params.length > 0 ? params : undefined);

    res.json(result?.rows || []);
  } catch (error) {
    console.error("Error fetching reviews:", error);
    res.status(500).json({ error: "Failed to fetch reviews" });
  }
}

export async function createReview(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const user = getUserFromRequest(req);

    if (!user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const { product_id, rating, comment } = req.body;

    if (!product_id || !rating) {
      res.status(400).json({ error: "Product ID and rating are required" });
      return;
    }

    if (rating < 1 || rating > 5) {
      res.status(400).json({ error: "Rating must be between 1 and 5" });
      return;
    }

    const productCheck = await query("SELECT id FROM products WHERE id = $1", [
      product_id,
    ]);

    if (!productCheck?.rows?.length) {
      res.status(404).json({ error: "Product not found" });
      return;
    }

    const existingReview = await query(
      "SELECT id FROM reviews WHERE user_id = $1 AND product_id = $2",
      [user.id, product_id]
    );

    if (existingReview?.rows?.length) {
      res.status(400).json({ error: "You have already reviewed this product" });
      return;
    }

    const result = await query(
      "INSERT INTO reviews (user_id, product_id, rating, comment) VALUES ($1, $2, $3, $4) RETURNING *",
      [user.id, product_id, rating, comment || null]
    );

    res.status(201).json(result?.rows?.[0]);
  } catch (error) {
    console.error("Error creating review:", error);
    res.status(500).json({ error: "Failed to create review" });
  }
}
