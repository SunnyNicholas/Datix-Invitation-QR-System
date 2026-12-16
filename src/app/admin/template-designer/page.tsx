"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  Type,
  QrCode,
  Image as ImageIcon,
  Save,
  CheckCircle,
  Eye,
  RotateCcw,
  Palette,
  Move,
  Sliders,
  Upload,
} from "lucide-react";
import { useEvent } from "@/components/EventProvider";

interface ElementItem {
  id: string;
  type: "text" | "qr" | "image";
  field?: string;
  text?: string;
  x: number;
  y: number;
  width?: number;
  height?: number;
  fontSize?: number;
  fontFamily?: string;
  fontWeight?: string;
  color?: string;
  alignment?: "left" | "center" | "right";
  opacity?: number;
}

export default function TemplateDesignerPage() {
  const router = useRouter();
  const { currentEventId } = useEvent();

  const [templateName, setTemplateName] = useState("Luxury Black & Gold Template");
  const [description, setDescription] = useState("Custom invitation design for Sample Send-Off");
  const [bgPath, setBgPath] = useState<string | null>(null);
  const [width, setWidth] = useState(1080);
  const [height, setHeight] = useState(1350);
  const [elements, setElements] = useState<ElementItem[]>(getInitialElements());
  const [selectedId, setSelectedId] = useState<string | null>("guest_name");
  const [previewMode, setPreviewMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const selectedElement = elements.find((el) => el.id === selectedId) || null;

  const handleAddField = (fieldKey: string, defaultLabel: string, type: "text" | "qr" = "text") => {
    const newId = `el_${Date.now()}`;
    const newEl: ElementItem = {
      id: newId,
      type,
      field: fieldKey,
      text: type === "qr" ? undefined : `{{${fieldKey}}}`,
      x: 540,
      y: 500,
      width: type === "qr" ? 280 : undefined,
      height: type === "qr" ? 280 : undefined,
      fontSize: 28,
      fontFamily: "Georgia",
      fontWeight: "bold",
      color: "#D8AD4D",
      alignment: "center",
      opacity: 1,
    };

    setElements([...elements, newEl]);
    setSelectedId(newId);
  };

  const updateSelectedElement = (key: keyof ElementItem, value: any) => {
    if (!selectedId) return;
    setElements(
      elements.map((el) => {
        if (el.id === selectedId) {
          return { ...el, [key]: value };
        }
        return el;
      })
    );
  };

  const handleBgUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      setBgPath(event.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveTemplate = async (activateNow: boolean = false) => {
    setSaving(true);
    setSavedSuccess(false);

    const canvasJson = {
      width,
      height,
      backgroundColor: bgPath ? null : "#050B0B",
      elements,
    };

    try {
      const res = await fetch("/api/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId: currentEventId,
          name: templateName,
          description,
          backgroundPath: bgPath,
          width,
          height,
          orientation: "PORTRAIT",
          canvasJson,
          isActive: activateNow,
        }),
      });

      if (res.ok) {
        setSavedSuccess(true);
        setTimeout(() => setSavedSuccess(false), 3000);
      }
    } catch (err) {
      console.error("Save template error:", err);
    } finally {
      setSaving(false);
    }
  };

  const sampleValues: Record<string, string> = {
    GUEST_NAME: "JOHN PETER",
    INVITATION_TYPE: "DOUBLE",
    SEATS: "2",
    INVITATION_NUMBER: "SAMPLE-2026-0001",
    EVENT_NAME: "MARY'S SEND-OFF",
    HONOREE: "Jane Doe",
    EVENT_DATE: "15/08/2026",
    EVENT_TIME: "11:00 Jioni",
    VENUE: "Sample Hall - Dar es Salaam",
    DRESS_CODE: "Black & Gold",
    CATEGORY: "VIP",
    CONTACT_1: "Host: 0700000001",
    CONTACT_2: "Co-host: 0700000002",
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#111A33] border border-orange-500/20 p-6 rounded-3xl">
        <div>
          <h1 className="text-2xl font-serif font-bold text-orange-400 flex items-center space-x-2">
            <Sparkles className="w-6 h-6 text-orange-400" />
            <span>Visual Invitation Template Designer</span>
          </h1>
          <p className="text-xs text-zinc-400 font-mono mt-1">
            Drag dynamic tokens onto the canvas to visually layout invitations for Sample Send-Off.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setPreviewMode(!previewMode)}
            className="flex items-center space-x-2 bg-zinc-900 border border-orange-500/30 text-orange-300 px-3.5 py-2 rounded-xl text-xs font-semibold hover:bg-zinc-800 transition"
          >
            <Eye className="w-4 h-4" />
            <span>{previewMode ? "Edit Layout" : "Sample Data Preview"}</span>
          </button>
          <button
            onClick={() => handleSaveTemplate(false)}
            disabled={saving}
            className="flex items-center space-x-2 bg-zinc-800 border border-orange-500/40 text-orange-400 px-4 py-2 rounded-xl text-xs font-bold hover:bg-zinc-700 transition"
          >
            <Save className="w-4 h-4" />
            <span>Save Draft</span>
          </button>
          <button
            onClick={() => handleSaveTemplate(true)}
            disabled={saving}
            className="flex items-center space-x-2 bg-orange-500 text-black px-4 py-2 rounded-xl text-xs font-extrabold hover:bg-orange-400 transition shadow-lg"
          >
            <CheckCircle className="w-4 h-4" />
            <span>Save & Activate</span>
          </button>
        </div>
      </div>

      {savedSuccess && (
        <div className="bg-emerald-950/80 border border-emerald-500 text-emerald-200 text-xs p-3 rounded-xl font-bold text-center">
          ✓ Template Saved & Activated Successfully!
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT TOOLBAR: Field Palette */}
        <div className="lg:col-span-3 bg-[#111A33] border border-orange-500/20 p-4 rounded-3xl space-y-4">
          <h3 className="font-serif font-bold text-orange-400 text-xs uppercase tracking-wider flex items-center space-x-2 border-b border-orange-500/20 pb-2">
            <Palette className="w-4 h-4 text-orange-400" />
            <span>Dynamic Token Palette</span>
          </h3>

          <div className="space-y-1.5 text-xs">
            {[
              { field: "GUEST_NAME", label: "Guest Name" },
              { field: "INVITATION_TYPE", label: "Invitation Type" },
              { field: "SEATS", label: "Number of Seats" },
              { field: "INVITATION_NUMBER", label: "Invitation Number" },
              { field: "EVENT_NAME", label: "Event Name" },
              { field: "HONOREE", label: "Honoree Name" },
              { field: "EVENT_DATE", label: "Event Date" },
              { field: "EVENT_TIME", label: "Event Time" },
              { field: "VENUE", label: "Venue Location" },
              { field: "DRESS_CODE", label: "Dress Code" },
              { field: "CATEGORY", label: "Category" },
              { field: "CONTACT_1", label: "Contact RSVP 1" },
              { field: "CONTACT_2", label: "Contact RSVP 2" },
            ].map((f) => (
              <button
                key={f.field}
                onClick={() => handleAddField(f.field, f.label, "text")}
                className="w-full text-left bg-zinc-950 hover:bg-zinc-900 border border-orange-500/20 text-zinc-300 hover:text-orange-300 p-2.5 rounded-xl font-medium flex items-center justify-between transition"
              >
                <span>{f.label}</span>
                <span className="font-mono text-[10px] text-orange-400">{`{{${f.field}}}`}</span>
              </button>
            ))}

            <button
              onClick={() => handleAddField("QR_CODE", "QR Code", "qr")}
              className="w-full text-left bg-orange-500/10 hover:bg-orange-500/20 border border-orange-500/40 text-orange-300 p-2.5 rounded-xl font-bold flex items-center justify-between transition mt-2"
            >
              <span>Add Dynamic QR Code</span>
              <QrCode className="w-4 h-4 text-orange-400" />
            </button>
          </div>

          <div className="pt-3 border-t border-orange-500/20 space-y-2">
            <label className="text-xs text-zinc-400 font-semibold block">
              Template Background Image
            </label>
            <label className="flex items-center justify-center space-x-2 bg-zinc-950 border border-orange-500/30 hover:border-orange-400 text-orange-300 py-2.5 px-3 rounded-xl cursor-pointer text-xs transition">
              <Upload className="w-4 h-4" />
              <span>Upload Custom Design</span>
              <input type="file" accept="image/*" onChange={handleBgUpload} className="hidden" />
            </label>
          </div>
        </div>

        {/* CENTER: Canvas Workspace */}
        <div className="lg:col-span-6 bg-[#070B1A] border border-orange-500/30 p-6 rounded-3xl flex flex-col items-center justify-center relative min-h-[600px] overflow-hidden">
          <div
            style={{
              width: "432px",
              height: "540px",
              backgroundImage: bgPath ? `url(${bgPath})` : undefined,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }}
            className="relative bg-[#0D1817] border-4 border-orange-500/40 rounded-2xl shadow-2xl overflow-hidden select-none"
          >
            {/* Background Decorative Grid if no background uploaded */}
            {!bgPath && (
              <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#D8AD4D_1px,transparent_1px)] [background-size:16px_16px]" />
            )}

            {/* Elements Layer */}
            {elements.map((el) => {
              const isSelected = el.id === selectedId;
              const scaleX = 432 / width;
              const scaleY = 540 / height;

              const displayX = el.x * scaleX;
              const displayY = el.y * scaleY;

              if (el.type === "qr" || el.field === "QR_CODE") {
                const qrW = (el.width || 280) * scaleX;
                const qrH = (el.height || 280) * scaleY;
                return (
                  <div
                    key={el.id}
                    onClick={() => setSelectedId(el.id)}
                    style={{
                      position: "absolute",
                      left: `${displayX - qrW / 2}px`,
                      top: `${displayY - qrH / 2}px`,
                      width: `${qrW}px`,
                      height: `${qrH}px`,
                    }}
                    className={`bg-white border-2 rounded-lg flex flex-col items-center justify-center p-1 cursor-pointer transition ${
                      isSelected ? "border-orange-400 ring-2 ring-orange-400" : "border-zinc-800"
                    }`}
                  >
                    <QrCode className="w-12 h-12 text-black" />
                    <span className="text-[9px] font-mono text-black font-bold mt-1">QR CODE</span>
                  </div>
                );
              }

              let textContent = el.text || "";
              if (previewMode && el.field) {
                textContent = sampleValues[el.field] || textContent;
              }

              return (
                <div
                  key={el.id}
                  onClick={() => setSelectedId(el.id)}
                  style={{
                    position: "absolute",
                    left: `${displayX}px`,
                    top: `${displayY}px`,
                    transform: "translate(-50%, -50%)",
                    fontSize: `${(el.fontSize || 24) * scaleY}px`,
                    fontFamily: el.fontFamily || "Georgia",
                    fontWeight: el.fontWeight || "normal",
                    color: el.color || "#FFFFFF",
                    opacity: el.opacity ?? 1,
                    textAlign: el.alignment || "center",
                  }}
                  className={`cursor-pointer px-2 py-1 rounded transition border ${
                    isSelected
                      ? "border-orange-400 bg-orange-500/10 ring-1 ring-orange-400"
                      : "border-transparent hover:border-orange-500/30"
                  }`}
                >
                  {textContent}
                </div>
              );
            })}
          </div>
        </div>

        {/* RIGHT: Properties Editor */}
        <div className="lg:col-span-3 bg-[#111A33] border border-orange-500/20 p-4 rounded-3xl space-y-4">
          <h3 className="font-serif font-bold text-orange-400 text-xs uppercase tracking-wider flex items-center space-x-2 border-b border-orange-500/20 pb-2">
            <Sliders className="w-4 h-4 text-orange-400" />
            <span>Element Properties</span>
          </h3>

          {selectedElement ? (
            <div className="space-y-3 text-xs">
              <div className="bg-zinc-950 p-2.5 rounded-xl border border-orange-500/20">
                <span className="text-zinc-400">Element ID: </span>
                <span className="font-mono text-orange-300 font-bold">{selectedElement.id}</span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-zinc-400 text-[11px] block">X Position</label>
                  <input
                    type="number"
                    value={selectedElement.x}
                    onChange={(e) => updateSelectedElement("x", Number(e.target.value))}
                    className="w-full bg-zinc-950 border border-orange-500/30 text-white p-2 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="text-zinc-400 text-[11px] block">Y Position</label>
                  <input
                    type="number"
                    value={selectedElement.y}
                    onChange={(e) => updateSelectedElement("y", Number(e.target.value))}
                    className="w-full bg-zinc-950 border border-orange-500/30 text-white p-2 rounded-lg font-mono"
                  />
                </div>
              </div>

              {selectedElement.type === "text" && (
                <>
                  <div>
                    <label className="text-zinc-400 text-[11px] block">Font Size (px)</label>
                    <input
                      type="number"
                      value={selectedElement.fontSize || 24}
                      onChange={(e) => updateSelectedElement("fontSize", Number(e.target.value))}
                      className="w-full bg-zinc-950 border border-orange-500/30 text-white p-2 rounded-lg font-mono"
                    />
                  </div>

                  <div>
                    <label className="text-zinc-400 text-[11px] block">Font Color</label>
                    <input
                      type="color"
                      value={selectedElement.color || "#FFFFFF"}
                      onChange={(e) => updateSelectedElement("color", e.target.value)}
                      className="w-full h-9 bg-zinc-950 border border-orange-500/30 rounded-lg cursor-pointer p-1"
                    />
                  </div>

                  <div>
                    <label className="text-zinc-400 text-[11px] block">Font Family</label>
                    <select
                      value={selectedElement.fontFamily || "Georgia"}
                      onChange={(e) => updateSelectedElement("fontFamily", e.target.value)}
                      className="w-full bg-zinc-950 border border-orange-500/30 text-orange-300 p-2 rounded-lg"
                    >
                      <option value="Georgia">Georgia</option>
                      <option value="Times New Roman">Times New Roman</option>
                      <option value="Arial">Arial</option>
                      <option value="Helvetica">Helvetica</option>
                      <option value="Courier New">Courier New</option>
                    </select>
                  </div>
                </>
              )}

              <button
                onClick={() => {
                  setElements(elements.filter((el) => el.id !== selectedId));
                  setSelectedId(null);
                }}
                className="w-full bg-rose-950 border border-rose-500 text-rose-300 py-2 rounded-xl text-xs font-bold hover:bg-rose-900 transition mt-4"
              >
                Delete Selected Element
              </button>
            </div>
          ) : (
            <div className="text-center py-10 text-zinc-500 text-xs">
              Click an element on the canvas to edit its properties.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function getInitialElements(): ElementItem[] {
  return [
    { id: "header_title", type: "text", field: "EVENT_NAME", text: "{{EVENT_NAME}}", x: 540, y: 120, fontSize: 38, fontFamily: "Georgia", fontWeight: "bold", color: "#D8AD4D" },
    { id: "honoree_sub", type: "text", field: "HONOREE", text: "Honoring {{HONOREE}}", x: 540, y: 180, fontSize: 24, fontFamily: "Times New Roman", color: "#E7C46F" },
    { id: "guest_name", type: "text", field: "GUEST_NAME", text: "{{GUEST_NAME}}", x: 540, y: 350, fontSize: 48, fontFamily: "Georgia", fontWeight: "bold", color: "#FFFFFF" },
    { id: "invitation_type_seats", type: "text", field: "INVITATION_TYPE", text: "{{INVITATION_TYPE}} INVITATION • {{SEATS}} SEATS", x: 540, y: 430, fontSize: 22, fontFamily: "Arial", fontWeight: "bold", color: "#D8AD4D" },
    { id: "qr_element", type: "qr", field: "QR_CODE", x: 540, y: 650, width: 280, height: 280 },
    { id: "inv_no", type: "text", field: "INVITATION_NUMBER", text: "INV NO: {{INVITATION_NUMBER}}", x: 540, y: 830, fontSize: 18, fontFamily: "Courier New", fontWeight: "bold", color: "#E7C46F" },
    { id: "event_details_date", type: "text", field: "EVENT_DATE", text: "DATE: {{EVENT_DATE}} | TIME: {{EVENT_TIME}}", x: 540, y: 950, fontSize: 22, fontFamily: "Georgia", color: "#FFFFFF" },
    { id: "venue_detail", type: "text", field: "VENUE", text: "VENUE: {{VENUE}}", x: 540, y: 1010, fontSize: 22, fontFamily: "Georgia", color: "#FFFFFF" },
    { id: "dress_code", type: "text", field: "DRESS_CODE", text: "DRESS CODE: {{DRESS_CODE}}", x: 540, y: 1070, fontSize: 20, fontFamily: "Georgia", fontWeight: "bold", color: "#D8AD4D" },
  ];
}
