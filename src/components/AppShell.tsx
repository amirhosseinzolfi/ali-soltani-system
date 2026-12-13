"use client";

import React, { useEffect, useState } from "react";
import {
  Trees,
  LogOut,
  ClipboardCheck,
  Calendar,
  Trophy,
  Users,
  LayoutDashboard,
  Shield,
} from "lucide-react";
import LoginScreen from "./LoginScreen";
import DailyReportView from "./DailyReportView";
import CalendarReportsView from "./CalendarReportsView";
import LeaderboardView from "./LeaderboardView";
import WeeklySessionsView from "./WeeklySessionsView";
import AdminDashboardView from "./AdminDashboardView";
import TeamManagementView from "./TeamManagementView";

interface AuthUser {
  id: number;
  name: string;
  username: string;
  role: "admin" | "worker";
  phone: string;
  specialty: string;
  avatar_color: string;
}

interface QuickAccount {
  id: number;
  name: string;
  username: string;
  role: "admin" | "worker";
  specialty: string;
  avatar_color: string;
}

export default function AppShell() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [quickAccounts, setQuickAccounts] = useState<QuickAccount[]>([]);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState<string>("report");
  const [inspectWorkerId, setInspectWorkerId] = useState<string>("all");

  async function fetchMe() {
    setCheckingAuth(true);
    try {
      const res = await fetch("/api/auth/me");
      const data = await res.json();
      setUser(data.user || null);
      setQuickAccounts(data.quickAccounts || []);
      if (data.user) {
        setActiveTab("report");
        setInspectWorkerId(String(data.user.id));
      }
    } finally {
      setCheckingAuth(false);
    }
  }

  useEffect(() => {
    fetchMe();
  }, []);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    await fetchMe();
  }

  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-emerald-700 text-white flex items-center justify-center mx-auto animate-pulse">
            <Trees className="w-6 h-6" />
          </div>
          <p className="text-xs font-bold text-stone-500">در حال بارگذاری املاک سلطانی...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginScreen quickAccounts={quickAccounts} onLoginSuccess={fetchMe} />;
  }

  const isAdmin = user.role === "admin";
  const workerList = quickAccounts.map((a) => ({
    id: a.id,
    name: a.role === "admin" ? `${a.name} (مدیریت)` : a.name,
  }));

  const navItems = isAdmin
    ? [
        { id: "report", label: "گزارش من", icon: ClipboardCheck },
        { id: "dashboard", label: "داشبورد", icon: LayoutDashboard },
        { id: "calendar", label: "گزارش‌ها", icon: Calendar },
        { id: "ranking", label: "رتبه‌بندی", icon: Trophy },
        { id: "sessions", label: "جلسات", icon: Users },
        { id: "team", label: "تیم", icon: Shield },
      ]
    : [
        { id: "report", label: "گزارش امروز", icon: ClipboardCheck },
        { id: "calendar", label: "تقویم من", icon: Calendar },
        { id: "ranking", label: "رتبه‌بندی", icon: Trophy },
        { id: "sessions", label: "جلسات هفتگی", icon: Users },
      ];

  return (
    <div className="min-h-screen bg-[#f7f8f5] pb-24 md:pb-10">
      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-stone-200/80">
        <div className="max-w-3xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-700 to-emerald-900 text-amber-300 flex items-center justify-center shrink-0 shadow-sm">
              <Trees className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm font-black text-stone-900 truncate">املاک سلطانی شهریار</h1>
              <p className="text-[11px] text-stone-500 truncate">
                {user.name} • {isAdmin ? "مدیریت" : user.specialty}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="px-3 py-2 rounded-xl bg-stone-100 hover:bg-rose-50 hover:text-rose-700 text-stone-600 text-xs font-bold flex items-center gap-1.5 transition shrink-0"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">خروج</span>
          </button>
        </div>

        {/* Desktop Nav */}
        <div className="hidden md:block border-t border-stone-100 bg-white">
          <div className="max-w-3xl mx-auto px-4 flex items-center gap-1.5 py-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition ${
                    active
                      ? "bg-emerald-700 text-white shadow-sm"
                      : "text-stone-600 hover:bg-stone-100"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-3xl mx-auto px-4 pt-4">
        {activeTab === "report" && <DailyReportView userName={user.name} />}

        {isAdmin && activeTab === "dashboard" && (
          <AdminDashboardView
            adminName={user.name}
            onInspectWorker={(uid) => {
              setInspectWorkerId(String(uid));
              setActiveTab("calendar");
            }}
          />
        )}

        {activeTab === "calendar" && (
          <CalendarReportsView
            isAdmin={isAdmin}
            currentUserId={user.id}
            workers={workerList}
            initialUserId={inspectWorkerId}
          />
        )}

        {activeTab === "ranking" && (
          <LeaderboardView isAdmin={isAdmin} currentUserId={user.id} />
        )}

        {activeTab === "sessions" && <WeeklySessionsView isAdmin={isAdmin} />}

        {isAdmin && activeTab === "team" && <TeamManagementView />}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-stone-200 px-2 py-1.5 shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
        <div className="flex items-center justify-around">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex-1 min-w-0 flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition ${
                  active ? "text-emerald-700" : "text-stone-500"
                }`}
              >
                <div
                  className={`p-1.5 rounded-xl transition ${
                    active ? "bg-emerald-100 text-emerald-800" : ""
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <span className={`text-[10px] mt-0.5 ${active ? "font-extrabold" : "font-medium"}`}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

