import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { prisma } from "./prisma";

const JWT_SECRET = process.env.JWT_SECRET || "fallback-secret";

export interface JWTPayload {
  userId: string;
  email: string;
  role: string;
  name: string;
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export function signToken(payload: JWTPayload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "7d" });
}

export function verifyToken(token: string): JWTPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as JWTPayload;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<JWTPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;
  if (!token) return null;
  return verifyToken(token);
}

export async function requireAuth(): Promise<JWTPayload> {
  const session = await getSession();
  if (!session) throw new Error("Unauthorized");
  return session;
}

export async function requireManager(): Promise<JWTPayload> {
  const session = await requireAuth();
  if (session.role !== "manager") throw new Error("Forbidden");
  return session;
}

export async function seedDefaultUsers() {
  const count = await prisma.user.count();
  if (count > 0) return;

  await prisma.user.createMany({
    data: [
      {
        name: "מנהל המשרד",
        email: "manager@law.co.il",
        password: await hashPassword("manager123"),
        role: "manager",
        color: "#7C3AED",
      },
      {
        name: "עובד א",
        email: "employee1@law.co.il",
        password: await hashPassword("employee123"),
        role: "employee",
        color: "#2563EB",
      },
      {
        name: "עובד ב",
        email: "employee2@law.co.il",
        password: await hashPassword("employee123"),
        role: "employee",
        color: "#059669",
      },
    ],
  });
}
