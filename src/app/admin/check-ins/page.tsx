"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Clock, Building, UserCheck, Shield } from "lucide-react";
import { useEvent } from "@/components/EventProvider";

export default function CheckInsLogPage() {
  const { currentEventId } = useEvent();
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentEventId) return;
    setLoading(true);
    fetch(`/api/dashboard/stats?eventId=${currentEventId}`)
      .then((res) => res.json())
      .then((json) => {
        setData(json);
      })
      .finally(() => setLoading(false));
  }, [currentEventId]);

  return (
    <div className="space-y-6 font-sans">
      <div className="bg-[#111A33] border border-orange-500/20 p-6 rounded-3xl">
        <h1 className="text-2xl font-serif font-bold text-orange-400 flex items-center space-x-2">
          <CheckCircle2 className="w-6 h-6 text-orange-400" />
          <span>Check-in Audit Logs</span>
        </h1>
        <p className="text-xs text-zinc-400 font-mono mt-1">
          Detailed stream of verified check-ins including entrance gate, staff operator, timestamp, and seats granted.
        </p>
      </div>

      <div className="bg-[#111A33] border border-orange-500/20 rounded-3xl p-6 overflow-hidden shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-zinc-950 border-b border-orange-500/20 text-zinc-400 font-mono uppercase">
                <th className="py-3 px-4">Time</th>
                <th className="py-3 px-4">Guest Name</th>
                <th className="py-3 px-4">Invitation No</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Seats Granted</th>
                <th className="py-3 px-4">Entrance Point</th>
                <th className="py-3 px-4">Operator Staff</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-orange-500/10 text-zinc-200">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-orange-400">Loading check-in logs...</td>
                </tr>
              ) : !data?.recentCheckIns || data.recentCheckIns.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-zinc-500">No check-ins recorded yet.</td>
                </tr>
              ) : (
                data.recentCheckIns.map((item: any) => (
                  <tr key={item.checkInId} className="hover:bg-zinc-900/60 transition">
                    <td className="py-3 px-4 font-mono text-orange-300 font-bold">
                      {new Date(item.checkedInAt).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 font-bold text-white">{item.guestName}</td>
                    <td className="py-3 px-4 font-mono text-zinc-400">{item.invitationNumber}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-orange-500/10 text-orange-300 border border-orange-500/20">
                        {item.category}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-bold text-orange-400">{item.seats} SEATS</td>
                    <td className="py-3 px-4 text-zinc-300">{item.entranceName || "Main Entrance"}</td>
                    <td className="py-3 px-4 text-zinc-400">{item.staffName || "Staff Member"}</td>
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
