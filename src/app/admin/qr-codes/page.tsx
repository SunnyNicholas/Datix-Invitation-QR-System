"use client";

import React, { useState, useEffect } from "react";
import JSZip from "jszip";
import { saveAs } from "file-saver";
import QRCode from "qrcode";
import { QrCode, Download, Sparkles, Filter, CheckSquare, Square } from "lucide-react";
import { useEvent } from "@/components/EventProvider";

export default function BulkQRCodesPage() {
  const { currentEventId } = useEvent();
  const [guests, setGuests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [generatingZip, setGeneratingZip] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState("ALL");

  useEffect(() => {
    if (!currentEventId) return;
    fetchGuests();
  }, [categoryFilter, currentEventId]);

  const fetchGuests = async () => {
    if (!currentEventId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/guests?eventId=${currentEventId}&category=${categoryFilter}&limit=500`);
      const data = await res.json();
      if (res.ok && data.guests) {
        setGuests(data.guests);
        setSelectedIds(data.guests.map((g: any) => g.invitationId));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === guests.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(guests.map((g) => g.invitationId));
    }
  };

  const toggleSelect = (id: number) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((i) => i !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const handleDownloadZip = async () => {
    if (selectedIds.length === 0) return;

    setGeneratingZip(true);
    try {
      const zip = new JSZip();
      const selectedGuests = guests.filter((g) => selectedIds.includes(g.invitationId));

      for (const g of selectedGuests) {
        const url = `${window.location.origin}/validate/${g.tokenRaw}`;
        const qrDataUrl = await QRCode.toDataURL(url, {
          width: 600,
          margin: 2,
          color: { dark: "#050B0B", light: "#FFFFFF" },
        });

        const base64Data = qrDataUrl.replace(/^data:image\/png;base64,/, "");
        const fileName = `${g.invitationNumber}-${g.guestName.replace(/\s+/g, "_")}.png`;
        zip.file(fileName, base64Data, { base64: true });
      }

      const content = await zip.generateAsync({ type: "blob" });
      saveAs(content, `MARY-SENDOFF-QR-CODES-${new Date().toISOString().split("T")[0]}.zip`);
    } catch (err) {
      console.error("ZIP error:", err);
    } finally {
      setGeneratingZip(false);
    }
  };

  return (
    <div className="space-y-6 font-sans">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#111A33] border border-orange-500/20 p-6 rounded-3xl">
        <div>
          <h1 className="text-2xl font-serif font-bold text-orange-400 flex items-center space-x-2">
            <QrCode className="w-6 h-6 text-orange-400" />
            <span>Bulk QR Code Export</span>
          </h1>
          <p className="text-xs text-zinc-400 font-mono mt-1">
            Generate and download high-resolution QR PNG files packaged into a ZIP file for printing.
          </p>
        </div>

        <button
          onClick={handleDownloadZip}
          disabled={generatingZip || selectedIds.length === 0}
          className="flex items-center space-x-2 bg-orange-500 hover:bg-orange-400 text-black px-5 py-3 rounded-xl font-bold text-xs transition shadow-lg disabled:opacity-50"
        >
          <Download className="w-4 h-4" />
          <span>
            {generatingZip ? "Packing ZIP..." : `Download ${selectedIds.length} QR Codes (.ZIP)`}
          </span>
        </button>
      </div>

      <div className="bg-[#111A33] border border-orange-500/20 p-4 rounded-3xl flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <button
            onClick={toggleSelectAll}
            className="flex items-center space-x-2 text-xs text-orange-300 font-bold bg-zinc-950 border border-orange-500/30 px-3 py-1.5 rounded-lg"
          >
            {selectedIds.length === guests.length ? <CheckSquare className="w-4 h-4 text-orange-400" /> : <Square className="w-4 h-4" />}
            <span>Select All ({guests.length})</span>
          </button>
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="bg-zinc-950 border border-orange-500/30 text-orange-300 text-xs rounded-xl px-3 py-1.5"
        >
          <option value="ALL">All Categories</option>
          <option value="VIP">VIP</option>
          <option value="Guest">Guest</option>
          <option value="Family">Family</option>
          <option value="Friend">Friend</option>
        </select>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
        {loading ? (
          <div className="col-span-full py-12 text-center text-orange-400">Loading guests...</div>
        ) : (
          guests.map((g) => {
            const isSelected = selectedIds.includes(g.invitationId);
            return (
              <div
                key={g.invitationId}
                onClick={() => toggleSelect(g.invitationId)}
                className={`bg-[#111A33] border rounded-2xl p-3 flex flex-col items-center justify-between text-center cursor-pointer transition ${
                  isSelected ? "border-orange-400 ring-1 ring-orange-400 bg-orange-500/10" : "border-orange-500/20"
                }`}
              >
                <div className="w-full flex justify-between items-center text-xs">
                  <span className="font-mono text-[10px] text-orange-300">{g.invitationNumber}</span>
                  {isSelected ? <CheckSquare className="w-4 h-4 text-orange-400" /> : <Square className="w-4 h-4 text-zinc-600" />}
                </div>
                <div className="my-2 bg-white p-1 rounded-lg">
                  <QrCode className="w-16 h-16 text-black" />
                </div>
                <div className="font-bold text-xs text-white truncate w-full">{g.guestName}</div>
                <div className="text-[10px] text-zinc-400">{g.category}</div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
