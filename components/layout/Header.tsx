"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";

interface Reminder {
  id: string;
  title: string;
  dueAt: string;
  case?: { title: string; caseNumber: string };
}

export default function Header({ title }: { title: string }) {
  const { user } = useAuth();
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [showReminders, setShowReminders] = useState(false);

  useEffect(() => {
    fetch("/api/reminders?upcoming=true")
      .then((r) => r.json())
      .then(setReminders)
      .catch(() => {});
  }, []);

  const markDone = async (id: string) => {
    await fetch(`/api/reminders/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isDone: true }) });
    setReminders((r) => r.filter((x) => x.id !== id));
  };

  const now = new Date();
  const urgent = reminders.filter((r) => {
    const diff = new Date(r.dueAt).getTime() - now.getTime();
    return diff < 24 * 60 * 60 * 1000;
  });

  return (
    <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between sticky top-0 z-10">
      <h1 className="text-xl font-bold text-slate-800">{title}</h1>
      <div className="flex items-center gap-4">
        {/* Reminders Bell */}
        <div className="relative">
          <button
            onClick={() => setShowReminders(!showReminders)}
            className="relative w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center transition"
          >
            🔔
            {reminders.length > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center font-bold">
                {reminders.length > 9 ? "9+" : reminders.length}
              </span>
            )}
          </button>

          {showReminders && (
            <div className="absolute left-0 top-12 w-80 bg-white rounded-2xl shadow-2xl border border-slate-200 z-50 animate-fadeIn">
              <div className="p-4 border-b border-slate-100">
                <h3 className="font-semibold text-slate-800">תזכורות קרובות</h3>
              </div>
              {reminders.length === 0 ? (
                <div className="p-4 text-center text-slate-400 text-sm">אין תזכורות</div>
              ) : (
                <div className="max-h-72 overflow-y-auto">
                  {reminders.map((r) => {
                    const isUrgent = urgent.some((u) => u.id === r.id);
                    return (
                      <div key={r.id} className="p-3 hover:bg-slate-50 border-b border-slate-50 flex gap-2">
                        <div className="flex-1">
                          <div className={`text-sm font-medium ${isUrgent ? "text-red-600" : "text-slate-800"}`}>
                            {r.title}
                          </div>
                          {r.case && <div className="text-xs text-slate-400">{r.case.title}</div>}
                          <div className={`text-xs mt-1 ${isUrgent ? "text-red-500" : "text-slate-400"}`}>
                            {new Date(r.dueAt).toLocaleDateString("he-IL")}
                          </div>
                        </div>
                        <button
                          onClick={() => markDone(r.id)}
                          className="text-xs text-green-600 hover:text-green-700 font-medium whitespace-nowrap"
                        >
                          ✓ בוצע
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* User Badge */}
        <div className="flex items-center gap-2">
          <div
            className="w-9 h-9 rounded-full flex items-center justify-center text-white text-sm font-bold"
            style={{ backgroundColor: user?.color || "#6366f1" }}
          >
            {user?.name?.charAt(0) || "?"}
          </div>
          <span className="text-sm text-slate-700 font-medium">{user?.name}</span>
        </div>
      </div>

      {showReminders && (
        <div className="fixed inset-0 z-40" onClick={() => setShowReminders(false)} />
      )}
    </header>
  );
}
