"use client";

import React, { useEffect, useState } from "react";
import Papa from "papaparse";
import { FileSpreadsheet, Download, Printer, BarChart3, Users, CheckCircle, Ticket } from "lucide-react";
import { useEvent } from "@/components/EventProvider";

export default function ReportsPage() {
  const { currentEventId } = useEvent();
  const [statsData, setStatsData] = useState<any | null>(null);
  const [guests, setGuests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentEventId) return;

    async function loadData() {
      setLoading(true);
      try {
        const [sRes, gRes] = await Promise.all([
          fetch(`/api/dashboard/stats?eventId=${currentEventId}`),
          fetch(`/api/guests?eventId=${currentEventId}&limit=1000`),
        ]);
        const sJson = await sRes.json();
        const gJson = await gRes.json();

        setStatsData(sJson);
        setGuests(gJson.guests || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [currentEventId]);

  const handleExportFullCSV = () => {
    if (!guests.length) return;
    const csvData = guests.map((g) => ({
      "Invitation Number": g.invitationNumber,
      "Guest Name": g.guestName,
      Phone: g.phone || "",
      Email: g.email || "",
      Category: g.category,
      "Invitation Type": g.invitationType,
      Seats: g.seats,
      Status: g.invitationStatus,
      "Check-in Status": g.checkInId ? "CHECKED IN" : "PENDING",
      "Check-in Time": g.checkedInAt ? new Date(g.checkedInAt).toLocaleString() : "",
    }));

    const csvStr = Papa.unparse(csvData);
    const blob = new Blob([csvStr], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `MARY-SENDOFF-COMPLETE-REPORT-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
  };

  return (
    <div className="space-y-6 font-sans">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#111A33] border border-orange-500/20 p-6 rounded-3xl">
        <div>
          <h1 className="text-2xl font-serif font-bold text-orange-400 flex items-center space-x-2">
            <FileSpreadsheet className="w-6 h-6 text-orange-400" />
            <span>Event Attendance Reports & Data Export</span>
          </h1>
          <p className="text-xs text-zinc-400 font-mono mt-1">
            Export complete guest lists, category breakdown, seat utilization, and check-in audit records.
          </p>
        </div>

        <div className="flex space-x-2">
          <button
            onClick={handleExportFullCSV}
            className="flex items-center space-x-2 bg-orange-500 hover:bg-orange-400 text-black px-4 py-2.5 rounded-xl font-bold text-xs transition shadow-lg"
          >
            <Download className="w-4 h-4" />
            <span>Export Full CSV Report</span>
          </button>
          <button
            onClick={() => window.print()}
            className="flex items-center space-x-2 bg-zinc-900 border border-orange-500/30 text-orange-300 px-4 py-2.5 rounded-xl text-xs font-semibold hover:bg-zinc-800 transition"
          >
            <Printer className="w-4 h-4" />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {statsData && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-[#111A33] border border-orange-500/20 p-6 rounded-3xl space-y-3">
            <h3 className="font-serif font-bold text-orange-400 text-sm">Guest Summary</h3>
            <div className="text-xs space-y-2 text-zinc-300">
              <div className="flex justify-between">
                <span>Total Invitations Issued:</span>
                <span className="font-bold text-white">{statsData.stats.totalInvitations}</span>
              </div>
              <div className="flex justify-between">
                <span>Total Seats Allocated:</span>
                <span className="font-bold text-orange-300">{statsData.stats.totalSeats}</span>
              </div>
              <div className="flex justify-between">
                <span>Checked-in Guests:</span>
                <span className="font-bold text-emerald-400">{statsData.stats.checkedInGuests}</span>
              </div>
              <div className="flex justify-between">
                <span>Seats Occupied:</span>
                <span className="font-bold text-emerald-400">{statsData.stats.checkedInSeats}</span>
              </div>
              <div className="flex justify-between">
                <span>Revoked Invitations:</span>
                <span className="font-bold text-rose-400">{statsData.stats.revokedInvitations}</span>
              </div>
            </div>
          </div>

          <div className="bg-[#111A33] border border-orange-500/20 p-6 rounded-3xl space-y-3 md:col-span-2">
            <h3 className="font-serif font-bold text-orange-400 text-sm">Attendance by Category</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              {Object.keys(statsData.categoryStats || {}).map((cat) => {
                const item = statsData.categoryStats[cat];
                return (
                  <div key={cat} className="bg-zinc-950 p-3 rounded-2xl border border-orange-500/20 space-y-1">
                    <div className="font-bold text-white">{cat}</div>
                    <div className="text-[11px] text-orange-300">
                      {item.checkedInSeats} / {item.seats} Seats ({item.checkedIn} Guests)
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
