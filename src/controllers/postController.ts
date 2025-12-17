// src/controllers/post.controller.ts
import { Request, Response } from "express";
import { prisma } from "../lib/prisma";
import { createPostSchema, updatePostSchema, paginationSchema } from "../validators/post.schema";
import { AuthRequest } from "../middlewares/auth";
import { ZodError } from "zod";

/* -------------------------------- CREATE POST -------------------------------- */
export const createPost = async (req: AuthRequest, res: Response) => {
  try {
    const data = createPostSchema.parse(req.body);

    const post = await prisma.post.create({
      data: {
        ...data,
        authorId: req.user!.id, // Always the logged-in user
      },
    });

    res.status(201).json(post);
  } catch (e) {
    console.error(e);
    if (e instanceof ZodError) {
      return res.status(400).json({ message: e.issues.map(i => i.message).join(", ") });
    }
    res.status(500).json({ message: "Failed to create post" });
  }
};

/* -------------------------------- GET POSTS -------------------------------- */
// export const getPosts = async (req: Request, res: Response) => {
//   const { page, limit } = paginationSchema.parse(req.query);
//   const skip = (page - 1) * limit;

//   const [posts, total] = await Promise.all([
//     prisma.post.findMany({
//       where: { deletedAt: null },
//       skip,
//       take: limit,
//       include: { author: true },
//       orderBy: { createdAt: "desc" },
//     }),
//     prisma.post.count({ where: { deletedAt: null } }),
//   ]);

//   res.json({
//     data: posts,
//     meta: {
//       total,
//       page,
//       limit,
//       totalPages: Math.ceil(total / limit),
//     },
//   });
// };
/* -------------------------------- GET POSTS -------------------------------- */
export const getPosts = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const { page, limit } = paginationSchema.parse(req.query);
    const skip = (page - 1) * limit;

    const whereClause =
      req.user.role === "ADMIN"
        ? { deletedAt: null } // ADMIN → all posts
        : { deletedAt: null, authorId: req.user.id }; // USER → own posts only

    const [posts, total] = await Promise.all([
      prisma.post.findMany({
        where: whereClause,
        skip,
        take: limit,
        include: { author: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.post.count({ where: whereClause }),
    ]);

    res.json({
      data: posts,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch posts" });
  }
};

/* ----------------------------- GET SINGLE POST ----------------------------- */
export const getPostById = async (req: AuthRequest, res: Response) => {
  const postId = Number(req.params.id);

  const post = await prisma.post.findFirst({
    where:
      req.user!.role === "ADMIN"
        ? { id: postId, deletedAt: null }
        : { id: postId, deletedAt: null, authorId: req.user!.id },
    include: { author: true },
  });

  if (!post) return res.status(404).json({ message: "Post not found" });
  res.json(post);
};

/* ----------------------------- UPDATE POST ----------------------------- */
export const updatePost = async (req: AuthRequest, res: Response) => {
  try {
    const postId = Number(req.params.id);
    const data = updatePostSchema.parse(req.body);

    // Check ownership for USER
    const existingPost = await prisma.post.findFirst({
      where:
        req.user!.role === "ADMIN"
          ? { id: postId }
          : { id: postId, authorId: req.user!.id },
    });

    if (!existingPost) return res.status(403).json({ message: "Forbidden" });

    const updatedPost = await prisma.post.update({
      where: { id: postId },
      data,
    });

    res.json(updatedPost);
  } catch (e) {
    if (e instanceof ZodError) {
      return res.status(400).json({ message: e.issues.map(i => i.message).join(", ") });
    }
    res.status(500).json({ message: "Failed to update post" });
  }
};

/* ----------------------------- DELETE POST ----------------------------- */
export const deletePost = async (req: AuthRequest, res: Response) => {
  try {
    const postId = Number(req.params.id);

    // Check ownership for USER
    const existingPost = await prisma.post.findFirst({
      where:
        req.user!.role === "ADMIN"
          ? { id: postId }
          : { id: postId, authorId: req.user!.id },
    });

    if (!existingPost) return res.status(403).json({ message: "Forbidden" });

    await prisma.post.update({
      where: { id: postId },
      data: { deletedAt: new Date() },
    });

    res.status(200).json({ message: "Post deleted successfully" });
  } catch (error: any) {
    if (error.code === "P2025") return res.status(404).json({ message: "Post not found" });
    res.status(500).json({ message: "Failed to delete post" });
  }
};

/* ----------------------------- TOGGLE PUBLISH ----------------------------- */
export const togglePublishPost = async (req: AuthRequest, res: Response) => {
  try {
    const postId = Number(req.params.id);

    // Only ADMIN can toggle publish status
    if (req.user!.role !== "ADMIN") {
      return res.status(403).json({ message: "Forbidden" });
    }

    const post = await prisma.post.findFirst({
      where: { id: postId, deletedAt: null },
    });

    if (!post) return res.status(404).json({ message: "Post not found" });

    const updatedPost = await prisma.post.update({
      where: { id: postId },
      data: { published: !post.published },
    });

    res.json(updatedPost);
  } catch {
    res.status(500).json({ message: "Failed to toggle publish status" });
  }
};
