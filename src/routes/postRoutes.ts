import { Router } from "express";
import {
  createPost,
  getPosts,
  getPostById,
  updatePost,
  deletePost,
  togglePublishPost,
} from "../controllers/postController";
import { authenticate, authorize, isAdmin } from "../middlewares/auth";

const router = Router();

/* 🌐 Public */
// router.get("/", getPosts);
router.get("/", authenticate, getPosts);
router.get("/:id", getPostById);

/* 🔒 Authenticated */
router.post("/", authenticate, createPost);
router.put("/:id", authenticate, updatePost);

/* 🔒 Admin only */
router.patch(
  "/:id/publish",
  authenticate,
  authorize(["ADMIN"]),
  togglePublishPost
);

router.delete(
  "/:id",
  authenticate,
  authorize(["ADMIN"]),
  deletePost
);

export default router;
