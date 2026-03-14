import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { generateCaseNumber } from "@/lib/utils";

export async function GET(req: NextRequest) {
  try {
    const session = await requireAuth();
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const clientId = searchParams.get("clientId");
    const search = searchParams.get("search") || "";

    const where: Record<string, unknown> = {};
    if (status) where.status = status;
    if (clientId) where.clientId = clientId;
    if (search) where.title = { contains: search };
    if (session.role === "employee") {
      where.assignments = { some: { userId: session.userId } };
    }

    const cases = await prisma.case.findMany({
      where,
      include: {
        client: true,
        assignments: { include: { user: { select: { id: true, name: true, color: true } } } },
        debts: { select: { amount: true, paidAmount: true, status: true } },
        tasks: { select: { status: true } },
        reminders: { where: { isDone: false }, select: { id: true } },
        _count: { select: { timeEntries: true } },
      },
      orderBy: { updatedAt: "desc" },
    });
    return NextResponse.json(cases);
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireAuth();
    const data = await req.json();
    const { assignedUsers, ...caseData } = data;

    let caseNumber = generateCaseNumber();
    while (await prisma.case.findUnique({ where: { caseNumber } })) {
      caseNumber = generateCaseNumber();
    }

    const newCase = await prisma.case.create({
      data: {
        ...caseData,
        caseNumber,
        nextHearing: caseData.nextHearing ? new Date(caseData.nextHearing) : undefined,
        assignments: assignedUsers?.length
          ? { create: assignedUsers.map((uid: string) => ({ userId: uid })) }
          : undefined,
      },
      include: { client: true, assignments: { include: { user: true } } },
    });
    return NextResponse.json(newCase, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Error" }, { status: 500 });
  }
}
