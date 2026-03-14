import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET() {
  try {
    const session = await requireAuth();

    const [
      totalCases,
      openCases,
      activeCases,
      closedCases,
      totalClients,
      pendingDebts,
      pendingTasks,
      upcomingReminders,
      timeByUser,
      recentCases,
    ] = await Promise.all([
      prisma.case.count(),
      prisma.case.count({ where: { status: "open" } }),
      prisma.case.count({ where: { status: "active" } }),
      prisma.case.count({ where: { status: "closed" } }),
      prisma.client.count(),
      prisma.debt.aggregate({ where: { status: { in: ["pending", "partial", "overdue"] } }, _sum: { amount: true, paidAmount: true } }),
      prisma.task.count({ where: { status: { in: ["pending", "in_progress"] } } }),
      prisma.reminder.findMany({
        where: { userId: session.userId, isDone: false, dueAt: { gte: new Date(), lte: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) } },
        include: { case: { select: { title: true, caseNumber: true } } },
        orderBy: { dueAt: "asc" },
        take: 5,
      }),
      prisma.timeEntry.groupBy({
        by: ["userId"],
        _sum: { duration: true },
        where: { duration: { not: null } },
      }),
      prisma.case.findMany({
        orderBy: { updatedAt: "desc" },
        take: 5,
        include: { client: true, assignments: { include: { user: { select: { name: true, color: true } } } } },
      }),
    ]);

    const users = await prisma.user.findMany({ select: { id: true, name: true, color: true, role: true } });
    const timeByUserWithName = timeByUser.map((t) => {
      const user = users.find((u) => u.id === t.userId);
      return { ...t, user };
    });

    const totalDebt = (pendingDebts._sum.amount || 0) - (pendingDebts._sum.paidAmount || 0);

    return NextResponse.json({
      stats: { totalCases, openCases, activeCases, closedCases, totalClients, totalDebt, pendingTasks },
      upcomingReminders,
      timeByUser: timeByUserWithName,
      recentCases,
      users,
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
