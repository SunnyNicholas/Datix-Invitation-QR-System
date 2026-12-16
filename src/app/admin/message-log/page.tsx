"use client";

import React, { useEffect, useState } from "react";
import { MessageSquareText } from "lucide-react";
import { useEvent } from "@/components/EventProvider";

interface LogEntry {
  id: number;
  guestName: string | null;
  channel: string;
  messageType: string;
  recipient: string | null;
  status: string;
  errorMessage: string | null;
  createdAt: string;
}

const STATUS_STYLES: Record<string, string> = {
  SENT: "text-emerald-400",
  FAILED: "text-rose-400",
  NOT_CONFIGURED: "text-orange-400",
};

export default function MessageLogPage() {
  const { currentEventId } = useEvent();
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentEventId) return;
    setLoading(true);
    fetch(`/api/message-log?eventId=${currentEventId}`)
      .then((res) => res.json())
      .then((data) => setLogs(data.logs || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [currentEventId]);

  return (
    <div className="space-y-6 font-sans">
      <div className="bg-[#111A33] border border-orange-500/20 p-6 rounded-3xl">
        <h1 className="text-2xl font-serif font-bold text-orange-400 flex items-center space-x-2">
          <MessageSquareText className="w-6 h-6 text-orange-400" />
          <span>WhatsApp & SMS Send Log</span>
        </h1>
        <p className="text-xs text-zinc-400 font-mono mt-1">
          Every invitation and reminder send attempt for this event, including failures and
          not-yet-configured channels.
        </p>
      </div>

      <div className="bg-[#111A33] border border-orange-500/20 rounded-3xl p-6 overflow-hidden shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-zinc-950 border-b border-orange-500/20 text-zinc-400 font-mono uppercase">
                <th className="py-3 px-4">Time</th>
                <th className="py-3 px-4">Guest</th>
                <th className="py-3 px-4">Channel</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Recipient</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Error</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-orange-500/10 text-zinc-200">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-orange-400">Loading...</td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-zinc-500 font-serif">
                    No messages sent yet for this event.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-zinc-900/50 transition">
                    <td className="py-2.5 px-4 font-mono text-zinc-400">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-4 font-bold text-white">{log.guestName || "—"}</td>
                    <td className="py-2.5 px-4">{log.channel}</td>
                    <td className="py-2.5 px-4 text-zinc-400">{log.messageType}</td>
                    <td className="py-2.5 px-4 font-mono text-zinc-400">{log.recipient || "—"}</td>
                    <td className={`py-2.5 px-4 font-bold ${STATUS_STYLES[log.status] || ""}`}>
                      {log.status}
                    </td>
                    <td className="py-2.5 px-4 text-rose-300/80">{log.errorMessage || "—"}</td>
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
