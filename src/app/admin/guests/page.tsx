"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Papa from "papaparse";
import {
  Users,
  Search,
  Plus,
  Filter,
  Download,
  Share2,
  RefreshCw,
  Trash2,
  Eye,
  FileSpreadsheet,
  Upload,
  AlertCircle,
  XCircle,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
  Send,
} from "lucide-react";
import { useEvent } from "@/components/EventProvider";

interface GuestRecord {
  guestId: number;
  guestName: string;
  phone: string | null;
  email: string | null;
  category: string;
  notes: string | null;
  createdAt: string;
  invitationId: number;
  invitationNumber: string;
  invitationType: string;
  seats: number;
  tokenRaw: string;
  invitationStatus: "VALID" | "CHECKED_IN" | "REVOKED" | "EXPIRED";
  checkInId: number | null;
  checkedInAt: string | null;
}

export default function GuestManagementPage() {
  const { currentEventId } = useEvent();
  const [guests, setGuests] = useState<GuestRecord[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters & Search
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [checkedInFilter, setCheckedInFilter] = useState("ALL");

  // Pagination
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const limit = 20;

  // Import Modal
  const [importModalOpen, setMobileImportModalOpen] = useState(false);
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<any | null>(null);
  const [autoSendOnImport, setAutoSendOnImport] = useState(true);
  const [sendingGuestId, setSendingGuestId] = useState<number | null>(null);
  const [sendMessage, setSendMessage] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkSending, setBulkSending] = useState(false);

  const fetchGuests = async () => {
    if (!currentEventId) return;
    setLoading(true);
    try {
      const query = new URLSearchParams({
        eventId: String(currentEventId),
        search,
        category: categoryFilter,
        invitationType: typeFilter,
        status: statusFilter,
        checkedIn: checkedInFilter,
        page: String(page),
        limit: String(limit),
      });

      const res = await fetch(`/api/guests?${query.toString()}`);
      const data = await res.json();

      if (res.ok && data.guests) {
        setGuests(data.guests);
        setTotalPages(data.pagination.totalPages || 1);
      }
    } catch (err) {
      console.error("Error fetching guests:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGuests();
  }, [currentEventId, search, categoryFilter, typeFilter, statusFilter, checkedInFilter, page]);

  const handleRevoke = async (invitationId: number, name: string) => {
    if (!confirm(`Are you sure you want to REVOKE invitation for ${name}?`)) return;
    try {
      const res = await fetch(`/api/invitations/${invitationId}/revoke`, { method: "POST" });
      if (res.ok) fetchGuests();
    } catch (err) {
      console.error(err);
    }
  };

  const handleRegenerateQR = async (invitationId: number, name: string) => {
    if (!confirm(`Regenerate QR Code for ${name}? Old QR code will immediately become INVALID.`)) return;
    try {
      const res = await fetch(`/api/invitations/${invitationId}/regenerate-qr`, { method: "POST" });
      if (res.ok) fetchGuests();
    } catch (err) {
      console.error(err);
    }
  };

  const handleSendInvitation = async (guestId: number, name: string) => {
    setSendingGuestId(guestId);
    setSendMessage(null);
    try {
      const res = await fetch(`/api/guests/${guestId}/send-invitation`, { method: "POST" });
      const data = await res.json();
      if (res.ok) {
        const sent = data.results?.some((r: any) => r.status === "SENT");
        setSendMessage(
          sent
            ? `Invitation sent to ${name}.`
            : `Could not send to ${name} — check WhatsApp/SMS configuration or phone number.`,
        );
      } else {
        setSendMessage(data.error || `Failed to send invitation to ${name}.`);
      }
    } catch (err) {
      console.error(err);
      setSendMessage(`Failed to send invitation to ${name}.`);
    } finally {
      setSendingGuestId(null);
      setTimeout(() => setSendMessage(null), 4000);
    }
  };

  const toggleSelectAllOnPage = () => {
    const pageIds = guests.map((g) => g.guestId);
    const allSelected = pageIds.every((id) => selectedIds.includes(id)) && pageIds.length > 0;
    if (allSelected) {
      setSelectedIds(selectedIds.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds(Array.from(new Set([...selectedIds, ...pageIds])));
    }
  };

  const toggleSelectGuest = (guestId: number) => {
    setSelectedIds((prev) =>
      prev.includes(guestId) ? prev.filter((id) => id !== guestId) : [...prev, guestId],
    );
  };

  const runBulkSend = async (guestIds: number[] | undefined, confirmMessage: string) => {
    if (!confirm(confirmMessage)) return;
    setBulkSending(true);
    setSendMessage(null);
    try {
      const res = await fetch("/api/guests/bulk-send-invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId: currentEventId, guestIds }),
      });
      const data = await res.json();
      if (res.ok) {
        setSendMessage(`Sent ${data.sent} of ${data.total} invitations (${data.failed} failed).`);
        setSelectedIds([]);
      } else {
        setSendMessage(data.error || "Bulk send failed.");
      }
    } catch (err) {
      console.error(err);
      setSendMessage("Bulk send failed.");
    } finally {
      setBulkSending(false);
      setTimeout(() => setSendMessage(null), 6000);
    }
  };

  const handleBulkSendSelected = () => {
    runBulkSend(selectedIds, `Send invitations to ${selectedIds.length} selected guest(s) via WhatsApp/SMS?`);
  };

  const handleSendToAllInEvent = () => {
    runBulkSend(undefined, "Send invitations to EVERY guest in this event via WhatsApp/SMS? This cannot be undone.");
  };

  const handleDeleteGuest = async (guestId: number, name: string) => {
    if (!confirm(`Delete guest record for ${name}? This cannot be undone.`)) return;
    try {
      const res = await fetch(`/api/guests/${guestId}`, { method: "DELETE" });
      if (res.ok) fetchGuests();
    } catch (err) {
      console.error(err);
    }
  };

  const handleCSVImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!csvFile) return;

    setImporting(true);
    setImportResult(null);

    Papa.parse(csvFile, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        try {
          const res = await fetch("/api/guests/bulk-import", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ rows: results.data, eventId: currentEventId, autoSend: autoSendOnImport }),
          });
          const json = await res.json();
          if (res.ok) {
            setImportResult(json.summary);
            fetchGuests();
          } else {
            alert(json.error || "Import failed");
          }
        } catch (err) {
          console.error("CSV upload error:", err);
        } finally {
          setImporting(false);
        }
      },
    });
  };

  const exportCSV = () => {
    const csvData = guests.map((g) => ({
      "Invitation Number": g.invitationNumber,
      "Guest Name": g.guestName,
      Phone: g.phone || "",
      Category: g.category,
      Type: g.invitationType,
      Seats: g.seats,
      Status: g.invitationStatus,
      "Check-in Status": g.checkInId ? "CHECKED_IN" : "PENDING",
      "Checked-in Time": g.checkedInAt ? new Date(g.checkedInAt).toLocaleString() : "",
    }));

    const csvStr = Papa.unparse(csvData);
    const blob = new Blob([csvStr], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `MARY-SENDOFF-GUESTS-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
  };

  return (
    <div className="space-y-6 font-sans">
      {sendMessage && (
        <div className="bg-zinc-950/80 border border-orange-500/30 text-orange-300 text-xs p-3 rounded-xl font-semibold text-center">
          {sendMessage}
        </div>
      )}
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#111A33] border border-orange-500/20 p-6 rounded-3xl">
        <div>
          <h1 className="text-2xl font-serif font-bold text-orange-400 flex items-center space-x-2">
            <Users className="w-6 h-6 text-orange-400" />
            <span>Guest & Invitation Management</span>
          </h1>
          <p className="text-xs text-zinc-400 font-mono mt-1">
            Create guests, issue invitations, manage seat allocations, and revoke tokens.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/guests/add"
            className="flex items-center space-x-2 bg-orange-500 hover:bg-orange-400 text-black px-4 py-2.5 rounded-xl font-bold text-xs transition shadow-lg"
          >
            <Plus className="w-4 h-4" />
            <span>Add Single Guest</span>
          </Link>
          <button
            onClick={() => setMobileImportModalOpen(true)}
            className="flex items-center space-x-2 bg-zinc-900 hover:bg-zinc-800 text-orange-300 border border-orange-500/30 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition"
          >
            <Upload className="w-4 h-4" />
            <span>Bulk CSV Import</span>
          </button>
          <button
            onClick={exportCSV}
            className="flex items-center space-x-2 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-orange-500/20 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={handleSendToAllInEvent}
            disabled={bulkSending}
            className="flex items-center space-x-2 bg-zinc-900 hover:bg-emerald-950 text-emerald-400 border border-emerald-500/30 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            <span>{bulkSending ? "Sending..." : "Send to All in Event"}</span>
          </button>
        </div>
      </div>

      {selectedIds.length > 0 && (
        <div className="flex items-center justify-between bg-orange-500/10 border border-orange-500/30 px-4 py-3 rounded-2xl">
          <span className="text-xs font-semibold text-orange-300">
            {selectedIds.length} guest(s) selected
          </span>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setSelectedIds([])}
              className="text-xs text-zinc-400 hover:text-white font-semibold px-3 py-1.5"
            >
              Clear
            </button>
            <button
              onClick={handleBulkSendSelected}
              disabled={bulkSending}
              className="flex items-center space-x-2 bg-orange-500 hover:bg-orange-400 text-black px-4 py-2 rounded-xl text-xs font-bold transition disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{bulkSending ? "Sending..." : `Send to Selected (${selectedIds.length})`}</span>
            </button>
          </div>
        </div>
      )}

      {/* Filters & Search Controls */}
      <div className="bg-[#111A33] border border-orange-500/20 p-4 rounded-3xl space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          {/* Search Box */}
          <div className="relative md:col-span-2">
            <Search className="w-4 h-4 text-orange-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search by name, phone, or inv number..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-zinc-950 border border-orange-500/30 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-orange-400 font-sans"
            />
          </div>

          {/* Category Filter */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="bg-zinc-950 border border-orange-500/30 text-orange-300 text-xs rounded-xl px-3 py-2"
          >
            <option value="ALL">All Categories</option>
            <option value="VIP">VIP</option>
            <option value="Guest">Guest</option>
            <option value="Family">Family</option>
            <option value="Friend">Friend</option>
            <option value="Special Guest">Special Guest</option>
          </select>

          {/* Type Filter */}
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="bg-zinc-950 border border-orange-500/30 text-orange-300 text-xs rounded-xl px-3 py-2"
          >
            <option value="ALL">All Invitation Types</option>
            <option value="Single">Single (1 Seat)</option>
            <option value="Double">Double (2 Seats)</option>
            <option value="Triple">Triple (3 Seats)</option>
            <option value="Family">Family (4 Seats)</option>
            <option value="VIP">VIP</option>
          </select>

          {/* Checked-In Status Filter */}
          <select
            value={checkedInFilter}
            onChange={(e) => setCheckedInFilter(e.target.value)}
            className="bg-zinc-950 border border-orange-500/30 text-orange-300 text-xs rounded-xl px-3 py-2"
          >
            <option value="ALL">All Attendance</option>
            <option value="true">Checked In Only</option>
            <option value="false">Pending Check-in</option>
          </select>
        </div>
      </div>

      {/* Guest Table */}
      <div className="bg-[#111A33] border border-orange-500/20 rounded-3xl overflow-hidden shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-zinc-950 border-b border-orange-500/20 text-zinc-400 font-mono uppercase">
                <th className="py-3 px-4">
                  <input
                    type="checkbox"
                    checked={guests.length > 0 && guests.every((g) => selectedIds.includes(g.guestId))}
                    onChange={toggleSelectAllOnPage}
                    className="accent-orange-500"
                  />
                </th>
                <th className="py-3 px-4">Inv No</th>
                <th className="py-3 px-4">Guest Name</th>
                <th className="py-3 px-4">Phone</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Seats</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Check-in</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-orange-500/10 text-zinc-200">
              {loading ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-orange-400">
                    Loading guest records...
                  </td>
                </tr>
              ) : guests.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-zinc-500 font-serif">
                    No guests found matching search parameters.
                  </td>
                </tr>
              ) : (
                guests.map((g) => (
                  <tr key={g.guestId} className="hover:bg-zinc-900/60 transition">
                    <td className="py-3 px-4">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(g.guestId)}
                        onChange={() => toggleSelectGuest(g.guestId)}
                        className="accent-orange-500"
                      />
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-orange-300">{g.invitationNumber}</td>
                    <td className="py-3 px-4 font-bold text-white">{g.guestName}</td>
                    <td className="py-3 px-4 font-mono text-zinc-400">{g.phone || "—"}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-orange-500/10 text-orange-300 border border-orange-500/20">
                        {g.category}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-semibold text-zinc-300">{g.invitationType}</td>
                    <td className="py-3 px-4 font-bold text-orange-400">{g.seats} SEATS</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          g.invitationStatus === "VALID"
                            ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30"
                            : g.invitationStatus === "CHECKED_IN"
                            ? "bg-blue-500/10 text-blue-400 border border-blue-500/30"
                            : "bg-rose-500/10 text-rose-400 border border-rose-500/30"
                        }`}
                      >
                        {g.invitationStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px]">
                      {g.checkInId ? (
                        <span className="text-emerald-400 font-bold">
                          ✓ {new Date(g.checkedInAt!).toLocaleTimeString()}
                        </span>
                      ) : (
                        <span className="text-zinc-500">Pending</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end space-x-1.5">
                        <Link
                          href={`/invitation/${g.invitationNumber}`}
                          target="_blank"
                          className="p-1.5 bg-zinc-900 hover:bg-orange-500 hover:text-black text-orange-400 rounded-lg border border-orange-500/20 transition"
                          title="View Digital Invitation"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </Link>
                        <button
                          onClick={() => handleSendInvitation(g.guestId, g.guestName)}
                          disabled={sendingGuestId === g.guestId}
                          className="p-1.5 bg-zinc-900 hover:bg-emerald-950 text-emerald-400 rounded-lg border border-emerald-500/20 transition disabled:opacity-50"
                          title="Send Invitation via WhatsApp & SMS"
                        >
                          <Send className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleRegenerateQR(g.invitationId, g.guestName)}
                          className="p-1.5 bg-zinc-900 hover:bg-zinc-800 text-orange-300 rounded-lg border border-orange-500/20 transition"
                          title="Regenerate QR Code"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                        </button>
                        {g.invitationStatus !== "REVOKED" && (
                          <button
                            onClick={() => handleRevoke(g.invitationId, g.guestName)}
                            className="p-1.5 bg-zinc-900 hover:bg-rose-950 text-rose-400 rounded-lg border border-rose-500/30 transition"
                            title="Revoke Invitation"
                          >
                            <ShieldAlert className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          onClick={() => handleDeleteGuest(g.guestId, g.guestName)}
                          className="p-1.5 bg-zinc-900 hover:bg-rose-900 text-rose-500 rounded-lg border border-rose-500/20 transition"
                          title="Delete Guest Record"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="bg-zinc-950 border-t border-orange-500/20 p-4 flex items-center justify-between text-xs text-zinc-400">
          <span>
            Page {page} of {totalPages}
          </span>
          <div className="flex space-x-2">
            <button
              onClick={() => setPage(Math.max(1, page - 1))}
              disabled={page === 1}
              className="p-1.5 bg-zinc-900 border border-orange-500/20 rounded-lg text-orange-300 disabled:opacity-50"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setPage(Math.min(totalPages, page + 1))}
              disabled={page >= totalPages}
              className="p-1.5 bg-zinc-900 border border-orange-500/20 rounded-lg text-orange-300 disabled:opacity-50"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* CSV Import Modal */}
      {importModalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#111A33] border border-orange-500/40 rounded-3xl p-6 max-w-md w-full space-y-4">
            <div className="flex items-center justify-between border-b border-orange-500/20 pb-3">
              <h3 className="font-serif font-bold text-orange-400 text-lg flex items-center space-x-2">
                <Upload className="w-5 h-5 text-orange-400" />
                <span>Bulk CSV Guest Upload</span>
              </h3>
              <button
                onClick={() => setMobileImportModalOpen(false)}
                className="text-zinc-500 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCSVImport} className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs text-zinc-400 block font-medium">
                  Select CSV File with columns: <span className="text-orange-300 font-mono">Guest Name, Phone, Category, Invitation Type, Seats</span>
                </label>
                <input
                  type="file"
                  accept=".csv"
                  required
                  onChange={(e) => setCsvFile(e.target.files?.[0] || null)}
                  className="w-full bg-zinc-950 border border-orange-500/30 rounded-xl p-3 text-xs text-zinc-300"
                />
              </div>

              <label className="flex items-center space-x-2 text-xs text-zinc-300">
                <input
                  type="checkbox"
                  checked={autoSendOnImport}
                  onChange={(e) => setAutoSendOnImport(e.target.checked)}
                  className="accent-orange-500"
                />
                <span>Send invitations automatically via WhatsApp/SMS after import</span>
              </label>

              {importResult && (
                <div className="bg-emerald-950/80 border border-emerald-500 p-3 rounded-xl text-xs space-y-1 text-emerald-200">
                  <p className="font-bold">✓ Bulk Import Complete!</p>
                  <p>Total Processed: {importResult.total}</p>
                  <p>Guests Created: {importResult.created}</p>
                  <p>Duplicates Skipped: {importResult.duplicates}</p>
                  <p>Errors/Skipped: {importResult.errors}</p>
                  {autoSendOnImport && <p>Invitations Sent: {importResult.sent}</p>}
                </div>
              )}

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setMobileImportModalOpen(false)}
                  className="bg-zinc-800 text-zinc-300 px-4 py-2 rounded-xl text-xs font-semibold"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={importing || !csvFile}
                  className="bg-orange-500 hover:bg-orange-400 text-black px-4 py-2 rounded-xl text-xs font-bold"
                >
                  {importing ? "Importing..." : "Process Upload"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
