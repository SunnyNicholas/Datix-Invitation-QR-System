"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  CheckCircle2,
  Ticket,
  AlertOctagon,
  TrendingUp,
  Clock,
  Sparkles,
  UserPlus,
  ScanLine,
  FileSpreadsheet,
  RefreshCw,
  MapPin,
  Calendar,
} from "lucide-react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import { Line, Doughnut } from "react-chartjs-2";
import { useEvent } from "@/components/EventProvider";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
);

interface DashboardStats {
  event: {
    name: string;
    honoree: string;
    date: string;
    time: string;
    venue: string;
    dressCode: string;
  };
  stats: {
    totalInvitations: number;
    totalGuests: number;
    totalSeats: number;
    checkedInGuests: number;
    checkedInSeats: number;
    remainingGuests: number;
    remainingSeats: number;
    revokedInvitations: number;
    attendancePercentage: number;
  };
  categoryStats: Record<string, { total: number; checkedIn: number; seats: number; checkedInSeats: number }>;
  typeStats: Record<string, { count: number; checkedIn: number }>;
  hourlyCheckIns: Record<string, number>;
  recentCheckIns: Array<{
    checkInId: number;
    checkedInAt: string;
    guestName: string;
    category: string;
    seats: number;
    invitationNumber: string;
    entranceName?: string;
    staffName?: string;
  }>;
}

export default function AdminDashboardPage() {
  const { currentEventId } = useEvent();
  const [data, setData] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    if (!currentEventId) return;
    try {
      const res = await fetch(`/api/dashboard/stats?eventId=${currentEventId}`);
      const json = await res.json();
      if (res.ok) {
        setData(json);
      }
    } catch (err) {
      console.error("Dashboard fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!currentEventId) return;
    setLoading(true);
    fetchStats();
    // Auto refresh every 10 seconds for live attendance
    const interval = setInterval(fetchStats, 10000);
    return () => clearInterval(interval);
  }, [currentEventId]);

  if (loading || !data) {
    return (
      <div className="flex flex-col items-center justify-center py-20 space-y-4">
        <Sparkles className="w-10 h-10 text-orange-400 animate-spin" />
        <p className="font-serif text-orange-300 text-sm">Loading Live Event Attendance...</p>
      </div>
    );
  }

  const { stats, event, categoryStats, hourlyCheckIns, recentCheckIns } = data;

  // Chart Data: Attendance by Category
  const categoryLabels = Object.keys(categoryStats);
  const categoryCheckedIn = categoryLabels.map((cat) => categoryStats[cat].checkedInSeats);
  const categoryTotal = categoryLabels.map((cat) => categoryStats[cat].seats);

  const categoryDoughnutData = {
    labels: categoryLabels,
    datasets: [
      {
        label: "Seats Checked In",
        data: categoryCheckedIn.length > 0 ? categoryCheckedIn : [0],
        backgroundColor: ["#D8AD4D", "#10B981", "#3B82F6", "#EC4899", "#8B5CF6"],
        borderColor: "#111A33",
        borderWidth: 2,
      },
    ],
  };

  // Chart Data: Check-ins by Hour
  const hourLabels = Object.keys(hourlyCheckIns).sort();
  const hourlyValues = hourLabels.map((h) => hourlyCheckIns[h]);

  const hourlyLineData = {
    labels: hourLabels.length > 0 ? hourLabels : ["11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00"],
    datasets: [
      {
        label: "Check-in Volume / Hour",
        data: hourlyValues.length > 0 ? hourlyValues : [0, 0, 0, 0, 0, 0, 0, 0],
        borderColor: "#D8AD4D",
        backgroundColor: "rgba(216, 173, 77, 0.2)",
        fill: true,
        tension: 0.4,
      },
    ],
  };

  return (
    <div className="space-y-8 font-sans">
      {/* Top Banner / Event Title */}
      <div className="bg-[#111A33] border border-orange-500/30 rounded-3xl p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden shadow-2xl">
        <div className="space-y-2 z-10">
          <div className="flex items-center space-x-2">
            <span className="bg-orange-500/10 border border-orange-500/30 text-orange-400 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
              LIVE EVENT DASHBOARD
            </span>
            <span className="flex items-center space-x-1 text-[11px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/30">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
              <span>AUTO-POLLING (10s)</span>
            </span>
          </div>
          <h1 className="text-3xl md:text-4xl font-serif font-bold text-white tracking-wide">
            {event?.name || "DATIX SOLUTION"}
          </h1>
          <p className="text-sm text-zinc-300 font-medium">
            Honoring: <span className="text-orange-300 font-semibold">{event?.honoree}</span>
          </p>
          <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-400 pt-2">
            <span className="flex items-center space-x-1">
              <Calendar className="w-4 h-4 text-orange-400" />
              <span>{event?.date} • {event?.time}</span>
            </span>
            <span className="flex items-center space-x-1">
              <MapPin className="w-4 h-4 text-orange-400" />
              <span>{event?.venue}</span>
            </span>
          </div>
        </div>

        {/* Quick Action Buttons */}
        <div className="flex flex-wrap gap-2 z-10 w-full md:w-auto">
          <Link
            href="/admin/guests/add"
            className="flex-1 md:flex-none flex items-center justify-center space-x-2 bg-orange-500 hover:bg-orange-400 text-black px-4 py-2.5 rounded-xl font-bold text-xs transition shadow-lg"
          >
            <UserPlus className="w-4 h-4" />
            <span>Add Guest</span>
          </Link>
          <Link
            href="/scanner"
            className="flex-1 md:flex-none flex items-center justify-center space-x-2 bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2.5 rounded-xl font-bold text-xs transition shadow-lg"
          >
            <ScanLine className="w-4 h-4" />
            <span>Mobile Scanner</span>
          </Link>
          <button
            onClick={fetchStats}
            className="p-2.5 rounded-xl bg-zinc-900 border border-orange-500/30 text-orange-400 hover:bg-zinc-800 transition"
            title="Refresh Live Data"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main KPI Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
        <div className="bg-[#111A33] border border-orange-500/20 p-5 rounded-2xl space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-400">Total Invitations</span>
            <Ticket className="w-5 h-5 text-orange-400" />
          </div>
          <div className="text-3xl font-serif font-bold text-white">{stats.totalInvitations}</div>
          <div className="text-[11px] text-zinc-400 font-mono">{stats.totalGuests} Guests Registered</div>
        </div>

        <div className="bg-[#111A33] border border-orange-500/20 p-5 rounded-2xl space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-400">Total Allocated Seats</span>
            <Users className="w-5 h-5 text-orange-400" />
          </div>
          <div className="text-3xl font-serif font-bold text-orange-400">{stats.totalSeats}</div>
          <div className="text-[11px] text-zinc-400 font-mono">Maximum Capacity</div>
        </div>

        <div className="bg-[#111A33] border border-emerald-500/30 p-5 rounded-2xl space-y-2 bg-emerald-950/10">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-300">Checked-In Guests</span>
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          </div>
          <div className="text-3xl font-serif font-bold text-emerald-400">{stats.checkedInGuests}</div>
          <div className="text-[11px] text-emerald-300/80 font-mono">{stats.checkedInSeats} Seats Used</div>
        </div>

        <div className="bg-[#111A33] border border-orange-500/20 p-5 rounded-2xl space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-400">Remaining Seats</span>
            <TrendingUp className="w-5 h-5 text-zinc-400" />
          </div>
          <div className="text-3xl font-serif font-bold text-white">{stats.remainingSeats}</div>
          <div className="text-[11px] text-zinc-400 font-mono">{stats.remainingGuests} Unchecked Guests</div>
        </div>
      </div>

      {/* Attendance Progress Bar */}
      <div className="bg-[#111A33] border border-orange-500/20 p-6 rounded-3xl space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-sm font-serif font-bold text-orange-400">
            Overall Attendance Rate
          </span>
          <span className="font-mono text-lg font-bold text-orange-300">
            {stats.attendancePercentage}% ({stats.checkedInSeats} / {stats.totalSeats} Seats)
          </span>
        </div>
        <div className="w-full h-4 bg-zinc-950 rounded-full border border-orange-500/30 overflow-hidden p-0.5">
          <div
            className="h-full bg-gradient-to-r from-orange-600 via-orange-400 to-emerald-400 rounded-full transition-all duration-500 shadow-lg"
            style={{ width: `${Math.min(100, stats.attendancePercentage)}%` }}
          ></div>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Check-ins by Hour Line Chart */}
        <div className="bg-[#111A33] border border-orange-500/20 p-6 rounded-3xl space-y-4">
          <h3 className="font-serif text-lg font-bold text-orange-400 flex items-center space-x-2">
            <Clock className="w-5 h-5 text-orange-400" />
            <span>Check-in Traffic by Hour</span>
          </h3>
          <div className="h-64 flex items-center justify-center">
            <Line
              data={hourlyLineData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                  legend: { labels: { color: "#A1A1AA", font: { size: 12 } } },
                },
                scales: {
                  x: { ticks: { color: "#A1A1AA" }, grid: { color: "rgba(255,255,255,0.05)" } },
                  y: { ticks: { color: "#A1A1AA" }, grid: { color: "rgba(255,255,255,0.05)" } },
                },
              }}
            />
          </div>
        </div>

        {/* Attendance by Category Doughnut */}
        <div className="bg-[#111A33] border border-orange-500/20 p-6 rounded-3xl space-y-4">
          <h3 className="font-serif text-lg font-bold text-orange-400 flex items-center space-x-2">
            <Users className="w-5 h-5 text-orange-400" />
            <span>Attendance by Category</span>
          </h3>
          <div className="h-64 flex items-center justify-center">
            <Doughnut
              data={categoryDoughnutData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                  legend: { position: "right", labels: { color: "#A1A1AA", font: { size: 12 } } },
                },
              }}
            />
          </div>
        </div>
      </div>

      {/* Live Recent Check-in Feed */}
      <div className="bg-[#111A33] border border-orange-500/20 rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-orange-500/20 pb-3">
          <h3 className="font-serif text-lg font-bold text-orange-400 flex items-center space-x-2">
            <Clock className="w-5 h-5 text-orange-400" />
            <span>Live Entrance Check-in Feed</span>
          </h3>
          <span className="text-xs text-zinc-400 font-mono">10 Most Recent Gate Check-ins</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-orange-500/10 text-zinc-400 uppercase font-mono">
                <th className="py-2.5 px-3">Time</th>
                <th className="py-2.5 px-3">Guest Name</th>
                <th className="py-2.5 px-3">Inv Number</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3">Seats</th>
                <th className="py-2.5 px-3">Entrance Gate</th>
                <th className="py-2.5 px-3">Staff</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-orange-500/10 text-zinc-200">
              {recentCheckIns.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-zinc-500 font-serif">
                    No check-ins recorded yet for this event.
                  </td>
                </tr>
              ) : (
                recentCheckIns.map((item) => (
                  <tr key={item.checkInId} className="hover:bg-zinc-900/50 transition">
                    <td className="py-3 px-3 font-mono text-orange-300">
                      {new Date(item.checkedInAt).toLocaleTimeString()}
                    </td>
                    <td className="py-3 px-3 font-bold text-white">{item.guestName}</td>
                    <td className="py-3 px-3 font-mono text-zinc-400">{item.invitationNumber}</td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-orange-500/10 text-orange-300 border border-orange-500/20">
                        {item.category}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-bold text-orange-400">{item.seats} SEATS</td>
                    <td className="py-3 px-3 text-zinc-300">{item.entranceName || "Main Entrance"}</td>
                    <td className="py-3 px-3 text-zinc-400">{item.staffName || "Staff"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
