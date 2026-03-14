"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/dashboard", icon: "📊", label: "לוח בקרה" },
  { href: "/cases", icon: "📁", label: "תיקים" },
  { href: "/clients", icon: "👥", label: "לקוחות" },
  { href: "/reminders", icon: "🔔", label: "תזכורות" },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  return (
    <div className="w-64 bg-slate-900 text-white flex flex-col h-screen sticky top-0">
      {/* Logo */}
      <div className="p-6 border-b border-slate-700">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-violet-600 rounded-xl flex items-center justify-center text-xl">⚖️</div>
          <div>
            <div className="font-bold text-sm leading-tight">מערכת ניהול</div>
            <div className="text-xs text-slate-400">תיקים משפטיים</div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-4 space-y-1">
        {navItems.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all",
                isActive
                  ? "bg-violet-600 text-white shadow-lg shadow-violet-900/50"
                  : "text-slate-400 hover:text-white hover:bg-slate-800"
              )}
            >
              <span className="text-lg">{item.icon}</span>
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* User */}
      <div className="p-4 border-t border-slate-700">
        <div className="flex items-center gap-3 mb-3">
          <div
            className="w-9 h-9 rounded-full flex items-center justify-center text-white text-sm font-bold"
            style={{ backgroundColor: user?.color || "#6366f1" }}
          >
            {user?.name?.charAt(0) || "?"}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium truncate">{user?.name}</div>
            <div className="text-xs text-slate-400">{user?.role === "manager" ? "מנהל" : "עובד"}</div>
          </div>
        </div>
        <button
          onClick={logout}
          className="w-full text-center text-xs text-slate-400 hover:text-red-400 transition py-1"
        >
          התנתק
        </button>
      </div>
    </div>
  );
}
