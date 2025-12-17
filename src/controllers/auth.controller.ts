import e, { Request, Response } from "express";
import bcrypt from "bcrypt";
import crypto from "crypto";
import { prisma } from "../lib/prisma";
import { signAccessToken, signRefreshToken } from "../lib/jwt";
import { registerSchema, loginSchema } from "../validators/auth.schema";
import { ZodError } from "zod";
/* -------------------------------- REGISTER -------------------------------- */
export const formatZodError = (error: ZodError) => {
  return error.issues.map((issue) => {
    return {
      path: issue.path,
      message: issue.message,
    };
  })
};
export const register = async (req: Request, res: Response) => {
  try {
    const data = registerSchema.parse(req.body);

    const existingUser = await prisma.user.findUnique({
      where: { email: data.email },
    });

    if (existingUser) {
      return res.status(409).json({ message: "Email already in use" });
    }

    const hashedPassword = await bcrypt.hash(data.password, 10);
    const verificationToken = crypto.randomBytes(32).toString("hex");

    await prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        password: hashedPassword,
        verificationToken,
        emailVerified: false,
        role: "USER", // Prisma enum
      },
    });

    // 🔗 TODO: send email
    // https://your-api.com/auth/verify-email?token=XXXX

    res.status(201).json({
      message: "Registration successful. Check email to verify account.",
    });
  } catch (error) {
    // if (error instanceof Error) {
    //   return res.status(400).json({ message: error.message });
    // }

    if (error instanceof ZodError) {
      return res.status(400).json({ 
        errors: error.issues,
        // need the message in humad readable format
        message: formatZodError(error).map((issue) => issue.message).join(", ") 
      });
    }
    res.status(500).json({ message: "Registration failed" });
  }
};

/* ----------------------------- EMAIL VERIFICATION ---------------------------- */

export const verifyEmail = async (req: Request, res: Response) => {
  const { token } = req.query;

  if (!token) {
    return res.status(400).json({ message: "Missing verification token" });
  }

  const user = await prisma.user.findFirst({
    where: { verificationToken: String(token) },
  });

  if (!user) {
    return res.status(400).json({ message: "Invalid or expired token" });
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      emailVerified: true,
      verificationToken: null,
    },
  });

  res.json({ message: "Email verified successfully" });
};

/* ---------------------------------- LOGIN ---------------------------------- */

export const login = async (req: Request, res: Response) => {
  try {
    const data = loginSchema.parse(req.body);

    const user = await prisma.user.findUnique({
      where: { email: data.email },
    });

    if (!user || !user.emailVerified) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const isMatch = await bcrypt.compare(data.password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const accessToken = signAccessToken({
      id: user.id,
      role: user.role,
    });

    const refreshToken = signRefreshToken({
      id: user.id,
    });

    await prisma.user.update({
      where: { id: user.id },
      data: { refreshToken },
    });

    res.json({
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    if (error instanceof Error) {
      return res.status(400).json({ message: error.message });
    }

    if (error instanceof ZodError) {
      return res.status(400).json({ 
        errors: error.issues,
        // need the message in humad readable format
        message: formatZodError(error).map((issue) => issue.message).join(", ") 
      });
    }
    res.status(500).json({ message: "Login failed" });
  }
};

/* ------------------------------- REFRESH TOKEN ------------------------------- */

export const refreshToken = async (req: Request, res: Response) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    return res.sendStatus(401);
  }

  const user = await prisma.user.findFirst({
    where: { refreshToken },
  });

  if (!user) {
    return res.sendStatus(403);
  }

  const newAccessToken = signAccessToken({
    id: user.id,
    role: user.role,
  });

  res.json({ accessToken: newAccessToken });
};

/* ---------------------------------- LOGOUT ---------------------------------- */

export const logout = async (req: Request, res: Response) => {
  const { refreshToken } = req.body;

  if (!refreshToken) return res.sendStatus(204);

  await prisma.user.updateMany({
    where: { refreshToken },
    data: { refreshToken: null },
  });

  res.sendStatus(204);
};
