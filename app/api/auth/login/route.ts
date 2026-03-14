import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyPassword, signToken, seedDefaultUsers } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    await seedDefaultUsers();
    const { email, password } = await req.json();
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !(await verifyPassword(password, user.password))) {
      return NextResponse.json({ error: "אימייל או סיסמה שגויים" }, { status: 401 });
    }
    const token = signToken({ userId: user.id, email: user.email, role: user.role, name: user.name });
    const response = NextResponse.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role, color: user.color } });
    response.cookies.set("token", token, { httpOnly: true, maxAge: 60 * 60 * 24 * 7, path: "/" });
    return response;
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "שגיאת שרת" }, { status: 500 });
  }
}
