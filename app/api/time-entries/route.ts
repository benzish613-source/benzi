import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    await requireAuth();
    const { searchParams } = new URL(req.url);
    const caseId = searchParams.get("caseId");
    const userId = searchParams.get("userId");

    const entries = await prisma.timeEntry.findMany({
      where: {
        ...(caseId ? { caseId } : {}),
        ...(userId ? { userId } : {}),
      },
      include: { user: { select: { id: true, name: true, color: true } }, case: { select: { id: true, title: true, caseNumber: true } } },
      orderBy: { startTime: "desc" },
    });
    return NextResponse.json(entries);
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireAuth();
    const data = await req.json();
    const entry = await prisma.timeEntry.create({
      data: {
        caseId: data.caseId,
        userId: data.userId || session.userId,
        startTime: new Date(data.startTime),
        endTime: data.endTime ? new Date(data.endTime) : undefined,
        duration: data.duration,
        description: data.description,
      },
      include: { user: { select: { id: true, name: true, color: true } } },
    });
    return NextResponse.json(entry, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Error" }, { status: 500 });
  }
}
