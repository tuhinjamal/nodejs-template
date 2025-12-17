// src/controllers/admin.controller.ts
import { Request, Response } from "express";
import { prisma } from "../lib/prisma";

export const getAdminStats = async (_: Request, res: Response) => {
  const [users, posts, publishedPosts] = await Promise.all([
    prisma.user.count(),
    prisma.post.count({ where: { deletedAt: null } }),
    prisma.post.count({ where: { published: true, deletedAt: null } }),
  ]);

  res.json({
    users,
    posts,
    publishedPosts,
  });
};
