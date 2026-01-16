import { Response } from "express";
import { query } from "../config/database";
import { AuthenticatedRequest, CartItem } from "../types";

export async function getOrders(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const user = req.user!;

    let ordersQuery = `
      SELECT o.*,
             json_agg(
               json_build_object(
                 'id', oi.id,
                 'product_id', oi.product_id,
                 'quantity', oi.quantity,
                 'unit_price', oi.unit_price,
                 'product_name', p.name
               )
             ) as items
      FROM orders o
      LEFT JOIN order_items oi ON o.id = oi.order_id
      LEFT JOIN products p ON oi.product_id = p.id
    `;

    const queryParams: unknown[] = [];

    if (user.role !== "admin") {
      ordersQuery += " WHERE o.user_id = $1";
      queryParams.push(user.id);
    }

    ordersQuery += " GROUP BY o.id ORDER BY o.created_at DESC";

    const result = await query(ordersQuery, queryParams);

    const orders = result?.rows.map((order) => ({
      ...order,
      total_amount: parseFloat(order.total_amount),
      items:
        order.items?.map(
          (item: { unit_price: string; [key: string]: unknown }) => ({
            ...item,
            unit_price: parseFloat(item.unit_price),
          })
        ) || [],
    }));

    res.json(orders);
  } catch (error) {
    console.error("Error fetching orders:", error);
    res.status(500).json({ error: "Failed to fetch orders" });
  }
}

export async function createOrder(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const user = req.user!;
    const { items } = req.body as { items: CartItem[] };

    if (!items || items.length === 0) {
      res.status(400).json({ error: "No items in cart" });
      return;
    }

    let totalAmount = 0;
    const orderItems: { product_id: number; quantity: number; unit_price: number }[] = [];

    for (const item of items) {
      const productResult = await query(
        "SELECT * FROM products WHERE id = $1",
        [item.product_id]
      );
      const product = productResult?.rows[0];

      if (!product) {
        res.status(400).json({ error: `Product ${item.product_id} not found` });
        return;
      }

      if (product.stock_quantity < item.quantity) {
        res.status(400).json({ error: `Insufficient stock for ${product.name}` });
        return;
      }

      const itemTotal = product.price * item.quantity;
      totalAmount += itemTotal;

      orderItems.push({
        product_id: item.product_id,
        quantity: item.quantity,
        unit_price: product.price,
      });
    }

    const orderResult = await query(
      "INSERT INTO orders (user_id, total_amount) VALUES ($1, $2) RETURNING *",
      [user.id, totalAmount]
    );

    const order = orderResult?.rows[0];

    for (const item of orderItems) {
      await query(
        "INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES ($1, $2, $3, $4)",
        [order.id, item.product_id, item.quantity, item.unit_price]
      );

      await query(
        "UPDATE products SET stock_quantity = stock_quantity - $1 WHERE id = $2",
        [item.quantity, item.product_id]
      );
    }

    res.json({
      message: "Order created successfully",
      order_id: order.id,
    });
  } catch (error) {
    console.error("Error creating order:", error);
    res.status(500).json({ error: "Failed to create order" });
  }
}
