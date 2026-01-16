import { Router } from "express";
import { getUsers, runDiagnostics } from "../controllers/admin.controller";
import { requireAdmin } from "../middleware/auth";

const router = Router();

router.get("/users", requireAdmin, getUsers);
router.post("/diagnostics", requireAdmin, runDiagnostics);

export default router;
