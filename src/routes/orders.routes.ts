import { Router } from "express";
import { getOrders, createOrder } from "../controllers/orders.controller";
import { requireAuth } from "../middleware/auth";

const router = Router();

router.get("/", requireAuth, getOrders);
router.post("/", requireAuth, createOrder);

export default router;
