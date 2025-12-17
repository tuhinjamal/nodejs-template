// src/routes/auth.routes.ts
import { Router } from "express";
import {
  register,
  login,
  refreshToken,
  verifyEmail,
} from "../controllers/auth.controller";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.post("/refresh", refreshToken);
router.get("/verify-email", verifyEmail);

export default router;
