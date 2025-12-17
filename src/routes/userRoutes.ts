import { Router } from "express";
import {
  createUser,
  getUsers,
  getUserById,
  updateUser,
  deleteUser,
} from "../controllers/userController";
import { authenticate, authorize } from "../middlewares/auth";

const router = Router();

/**
 * Read users (ADMIN, USER)
 */
router.get(
  "/",
  authenticate,
  authorize(["ADMIN", "USER"]),
  getUsers
);

router.get(
  "/:id",
  authenticate,
  authorize(["ADMIN", "USER"]),
  getUserById
);

/**
 * Create user (ADMIN only)
 */
router.post(
  "/",
  authenticate,
  authorize(["ADMIN"]),
  createUser
);

/**
 * Update user (ADMIN only)
 */
router.put(
  "/:id",
  authenticate,
  authorize(["ADMIN"]),
  updateUser
);

/**
 * Delete user (ADMIN only)
 */
router.delete(
  "/:id",
  authenticate,
  authorize(["ADMIN"]),
  deleteUser
);

export default router;
