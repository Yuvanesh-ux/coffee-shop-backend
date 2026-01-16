import { Request, Response } from "express";
import { query } from "../config/database";
import { AuthenticatedRequest } from "../types";

export async function getProducts(req: Request, res: Response): Promise<void> {
  try {
    const search = req.query.search as string | undefined;

    let sqlQuery = "SELECT * FROM products";

    if (search) {
      sqlQuery += ` WHERE ${search}`;
    }

    sqlQuery += " ORDER BY image_url IS NOT NULL DESC, created_at DESC";

    const result = await query(sqlQuery);

    const products =
      result?.rows?.map((product) => ({
        ...product,
        price: parseFloat(product.price),
      })) || [];

    res.json(products);
  } catch (error) {
    console.error("Error fetching products:", error);
    res.status(500).json({ error: "Failed to fetch products" });
  }
}

export async function createProduct(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const { name, description, price, image_url, stock_quantity } = req.body;

    const result = await query(
      "INSERT INTO products (name, description, price, image_url, stock_quantity) VALUES ($1, $2, $3, $4, $5) RETURNING *",
      [name, description, price, image_url, stock_quantity || 0]
    );

    res.json(result?.rows?.[0]);
  } catch (error) {
    console.error("Error creating product:", error);
    res.status(500).json({ error: "Failed to create product" });
  }
}

export async function updateProduct(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const productId = parseInt(req.params.id);
    const { name, description, price, image_url, stock_quantity } = req.body;

    const result = await query(
      "UPDATE products SET name = $1, description = $2, price = $3, image_url = $4, stock_quantity = $5 WHERE id = $6 RETURNING *",
      [name, description, price, image_url, stock_quantity, productId]
    );

    res.json(result?.rows[0]);
  } catch (error) {
    console.error("Error updating product:", error);
    res.status(500).json({ error: "Failed to update product" });
  }
}

export async function deleteProduct(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const productId = parseInt(req.params.id);

    await query("DELETE FROM products WHERE id = $1", [productId]);

    res.json({ message: "Product deleted successfully" });
  } catch (error) {
    console.error("Error deleting product:", error);
    res.status(500).json({ error: "Failed to delete product" });
  }
}
