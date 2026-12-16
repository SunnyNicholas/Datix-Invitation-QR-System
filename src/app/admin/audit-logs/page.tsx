"use client";

import React, { useEffect, useState } from "react";
import { History, Shield, Clock } from "lucide-react";

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/audit-logs")
      .then((res) => res.json())
      .then((json) => {
        if (json.auditLogs) setLogs(json.auditLogs);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6 font-sans">
      <div className="bg-[#111A33] border border-orange-500/20 p-6 rounded-3xl">
        <h1 className="text-2xl font-serif font-bold text-orange-400 flex items-center space-x-2">
          <History className="w-6 h-6 text-orange-400" />
          <span>Security Audit Trail Logs</span>
        </h1>
        <p className="text-xs text-zinc-400 font-mono mt-1">
          Chronological audit history of all administrative actions, QR regenerations, and system modifications.
        </p>
      </div>

      <div className="bg-[#111A33] border border-orange-500/20 rounded-3xl p-6 overflow-hidden shadow-2xl">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="bg-zinc-950 border-b border-orange-500/20 text-zinc-400 font-mono uppercase">
              <th className="py-3 px-4">Timestamp</th>
              <th className="py-3 px-4">User</th>
              <th className="py-3 px-4">Action</th>
              <th className="py-3 px-4">Entity</th>
              <th className="py-3 px-4">IP Address</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-orange-500/10 text-zinc-200">
            {loading ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-orange-400">Loading audit logs...</td>
              </tr>
            ) : logs.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-zinc-500">No logs found.</td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id} className="hover:bg-zinc-900/60 transition">
                  <td className="py-3 px-4 font-mono text-orange-300">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td className="py-3 px-4 font-bold text-white">{log.userName || "System"}</td>
                  <td className="py-3 px-4 font-mono text-xs text-orange-400">{log.action}</td>
                  <td className="py-3 px-4 text-zinc-300">
                    {log.entityType ? `${log.entityType} #${log.entityId || ""}` : "—"}
                  </td>
                  <td className="py-3 px-4 font-mono text-zinc-500">{log.ipAddress || "127.0.0.1"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
