import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAuth();
    const { id } = await params;
    const c = await prisma.case.findUnique({
      where: { id },
      include: {
        client: true,
        debts: { orderBy: { createdAt: "desc" } },
        tasks: { orderBy: { createdAt: "desc" } },
        timeEntries: { include: { user: { select: { id: true, name: true, color: true } } }, orderBy: { startTime: "desc" } },
        reminders: { include: { user: { select: { id: true, name: true } } }, orderBy: { dueAt: "asc" } },
        assignments: { include: { user: { select: { id: true, name: true, color: true } } } },
      },
    });
    if (!c) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(c);
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAuth();
    const { id } = await params;
    const data = await req.json();
    const { assignedUsers, ...caseData } = data;

    const updated = await prisma.case.update({
      where: { id },
      data: {
        ...caseData,
        nextHearing: caseData.nextHearing ? new Date(caseData.nextHearing) : null,
        closedAt: caseData.status === "closed" ? new Date() : caseData.status === "archived" ? new Date() : null,
      },
    });

    if (assignedUsers !== undefined) {
      await prisma.caseAssignment.deleteMany({ where: { caseId: id } });
      if (assignedUsers.length > 0) {
        await prisma.caseAssignment.createMany({
          data: assignedUsers.map((uid: string) => ({ caseId: id, userId: uid })),
        });
      }
    }

    return NextResponse.json(updated);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Error" }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAuth();
    const { id } = await params;
    await prisma.case.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Error" }, { status: 500 });
  }
}
