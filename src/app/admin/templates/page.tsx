"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Palette, Sparkles, CheckCircle, Plus, Trash2, Eye } from "lucide-react";
import { useEvent } from "@/components/EventProvider";

export default function TemplatesListPage() {
  const { currentEventId } = useEvent();
  const [templates, setTemplates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTemplates = async () => {
    if (!currentEventId) return;
    try {
      const res = await fetch(`/api/templates?eventId=${currentEventId}`);
      const json = await res.json();
      if (res.ok && json.templates) {
        setTemplates(json.templates);
      }
    } catch (err) {
      console.error("Fetch templates error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTemplates();
  }, [currentEventId]);

  const handleActivate = async (id: number) => {
    try {
      const res = await fetch(`/api/templates/${id}/activate`, { method: "POST" });
      if (res.ok) fetchTemplates();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: number, name: string) => {
    if (!confirm(`Delete template "${name}"?`)) return;
    try {
      const res = await fetch(`/api/templates/${id}`, { method: "DELETE" });
      if (res.ok) fetchTemplates();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6 font-sans">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#111A33] border border-orange-500/20 p-6 rounded-3xl">
        <div>
          <h1 className="text-2xl font-serif font-bold text-orange-400 flex items-center space-x-2">
            <Palette className="w-6 h-6 text-orange-400" />
            <span>Invitation Design Templates</span>
          </h1>
          <p className="text-xs text-zinc-400 font-mono mt-1">
            Manage, edit, activate, or duplicate dynamic invitation templates for Sample Send-Off.
          </p>
        </div>

        <Link
          href="/admin/template-designer"
          className="flex items-center space-x-2 bg-orange-500 hover:bg-orange-400 text-black px-4 py-2.5 rounded-xl font-bold text-xs transition shadow-lg w-fit"
        >
          <Plus className="w-4 h-4" />
          <span>Launch Template Designer</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          <div className="col-span-full py-12 text-center text-orange-400">Loading templates...</div>
        ) : templates.length === 0 ? (
          <div className="col-span-full py-12 text-center text-zinc-500">No templates found.</div>
        ) : (
          templates.map((tpl) => (
            <div
              key={tpl.id}
              className={`bg-[#111A33] border rounded-3xl p-5 space-y-4 flex flex-col justify-between shadow-xl transition ${
                tpl.isActive ? "border-orange-400 ring-1 ring-orange-400" : "border-orange-500/20"
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif font-bold text-lg text-white">{tpl.name}</h3>
                  {tpl.isActive ? (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-orange-500 text-black">
                      ACTIVE TEMPLATE ✓
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-zinc-900 text-zinc-400 border border-zinc-700">
                      DRAFT
                    </span>
                  )}
                </div>
                <p className="text-xs text-zinc-400">{tpl.description || "No description provided."}</p>
                <div className="text-[11px] font-mono text-zinc-500">
                  Dimensions: {tpl.width} x {tpl.height} px
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-orange-500/10">
                {!tpl.isActive && (
                  <button
                    onClick={() => handleActivate(tpl.id)}
                    className="flex items-center space-x-1 bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition"
                  >
                    <CheckCircle className="w-3.5 h-3.5" />
                    <span>Set Active</span>
                  </button>
                )}
                <div className="flex space-x-2 ml-auto">
                  <Link
                    href="/admin/template-designer"
                    className="p-2 bg-zinc-900 border border-orange-500/20 text-orange-300 hover:bg-zinc-800 rounded-lg text-xs"
                    title="Edit in Designer"
                  >
                    <Palette className="w-4 h-4" />
                  </Link>
                  <button
                    onClick={() => handleDelete(tpl.id, tpl.name)}
                    className="p-2 bg-zinc-900 border border-rose-500/20 text-rose-400 hover:bg-rose-950 rounded-lg text-xs"
                    title="Delete Template"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
