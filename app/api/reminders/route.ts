import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const session = await requireAuth();
    const { searchParams } = new URL(req.url);
    const upcoming = searchParams.get("upcoming") === "true";

    const where: Record<string, unknown> = { userId: session.userId };
    if (upcoming) {
      where.isDone = false;
      where.dueAt = { gte: new Date() };
    }

    const reminders = await prisma.reminder.findMany({
      where,
      include: { case: { select: { id: true, title: true, caseNumber: true } } },
      orderBy: { dueAt: "asc" },
    });
    return NextResponse.json(reminders);
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireAuth();
    const data = await req.json();
    const reminder = await prisma.reminder.create({
      data: {
        userId: session.userId,
        caseId: data.caseId || undefined,
        title: data.title,
        description: data.description,
        dueAt: new Date(data.dueAt),
      },
    });
    return NextResponse.json(reminder, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Error" }, { status: 500 });
  }
}
