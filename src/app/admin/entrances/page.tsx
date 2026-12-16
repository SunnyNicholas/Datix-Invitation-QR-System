"use client";

import React, { useState, useEffect } from "react";
import { Building, Plus } from "lucide-react";
import { useEvent } from "@/components/EventProvider";

export default function EntrancesPage() {
  const { currentEventId } = useEvent();
  const [entrances, setEntrances] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");

  const fetchEntrances = async () => {
    if (!currentEventId) return;
    try {
      const res = await fetch(`/api/entrances?eventId=${currentEventId}`);
      const json = await res.json();
      if (res.ok && json.entrances) setEntrances(json.entrances);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEntrances();
  }, [currentEventId]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      const res = await fetch("/api/entrances", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, location, eventId: currentEventId }),
      });
      if (res.ok) {
        setName("");
        setLocation("");
        fetchEntrances();
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6 font-sans">
      <div className="bg-[#111A33] border border-orange-500/20 p-6 rounded-3xl">
        <h1 className="text-2xl font-serif font-bold text-orange-400 flex items-center space-x-2">
          <Building className="w-6 h-6 text-orange-400" />
          <span>Entrance Point Gates</span>
        </h1>
        <p className="text-xs text-zinc-400 font-mono mt-1">
          Configure physical entrance gates (e.g. Main Entrance, VIP Entrance).
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleCreate} className="lg:col-span-5 bg-[#111A33] border border-orange-500/20 p-6 rounded-3xl space-y-4">
          <h3 className="font-serif font-bold text-orange-400 text-sm">Add New Entrance Gate</h3>
          <input
            type="text"
            required
            placeholder="Entrance Gate Name (e.g. VIP Gate B)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full bg-zinc-950 border border-orange-500/30 text-white rounded-xl p-3 text-xs"
          />
          <input
            type="text"
            placeholder="Physical Location Description"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="w-full bg-zinc-950 border border-orange-500/30 text-white rounded-xl p-3 text-xs"
          />
          <button
            type="submit"
            className="w-full bg-orange-500 text-black font-bold py-3 rounded-xl text-xs"
          >
            Create Entrance Gate
          </button>
        </form>

        <div className="lg:col-span-7 bg-[#111A33] border border-orange-500/20 rounded-3xl p-6 overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-orange-500/20 text-zinc-400 font-mono uppercase">
                <th className="py-2.5 px-3">Gate Name</th>
                <th className="py-2.5 px-3">Location</th>
                <th className="py-2.5 px-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-orange-500/10 text-zinc-200">
              {entrances.map((ent) => (
                <tr key={ent.id}>
                  <td className="py-3 px-3 font-bold text-white">{ent.name}</td>
                  <td className="py-3 px-3 text-zinc-400">{ent.location || "—"}</td>
                  <td className="py-3 px-3 text-emerald-400 font-bold">● ACTIVE</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
