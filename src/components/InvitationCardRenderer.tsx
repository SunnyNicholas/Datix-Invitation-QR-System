"use client";

import React, { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";

export interface InvitationCardData {
  invitationNumber: string;
  invitationType: string;
  seats: number;
  guestName: string;
  phone?: string;
  status?: string;
  category?: string;
  tokenRaw: string;
  customFields?: Record<string, string>;
  event: {
    name: string;
    honoree: string;
    date: string;
    time: string;
    venue: string;
    dressCode: string;
    contact1: string;
    contact2: string;
  };
  template?: {
    canvasJson?: any;
    backgroundPath?: string | null;
  } | null;
}

interface Props {
  data: InvitationCardData;
  scale?: number;
  onCanvasReady?: (canvas: HTMLCanvasElement) => void;
}

export function InvitationCardRenderer({ data, scale = 0.5, onCanvasReady }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function renderCard() {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const width = data.template?.canvasJson?.width || 1080;
      const height = data.template?.canvasJson?.height || 1350;

      canvas.width = width;
      canvas.height = height;

      // 1. Draw Background
      if (data.template?.backgroundPath) {
        const bgImg = new Image();
        bgImg.crossOrigin = "anonymous";
        await new Promise((resolve) => {
          bgImg.onload = resolve;
          bgImg.onerror = resolve;
          bgImg.src = data.template!.backgroundPath!;
        });
        ctx.drawImage(bgImg, 0, 0, width, height);
      } else {
        // Default Luxury Dark Gradient Background
        const grad = ctx.createLinearGradient(0, 0, width, height);
        grad.addColorStop(0, "#050B0B");
        grad.addColorStop(0.5, "#0D1817");
        grad.addColorStop(1, "#050B0B");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);

        // Gold Decorative Border
        ctx.strokeStyle = "#D8AD4D";
        ctx.lineWidth = 12;
        ctx.strokeRect(30, 30, width - 60, height - 60);

        ctx.strokeStyle = "#E7C46F";
        ctx.lineWidth = 2;
        ctx.strokeRect(45, 45, width - 90, height - 90);
      }

      // Generate QR Code Data URL
      const validationUrl = typeof window !== "undefined"
        ? `${window.location.origin}/validate/${data.tokenRaw}`
        : `https://maryssendoff.com/validate/${data.tokenRaw}`;

      const qrDataUrl = await QRCode.toDataURL(validationUrl, {
        width: 320,
        margin: 1,
        color: {
          dark: "#050B0B",
          light: "#FFFFFF",
        },
      });

      const qrImg = new Image();
      await new Promise((resolve) => {
        qrImg.onload = resolve;
        qrImg.src = qrDataUrl;
      });

      // 2. Render Elements from Canvas JSON or Fallback Layout
      const elements = data.template?.canvasJson?.elements || getFallbackElements();

      for (const el of elements) {
        ctx.save();
        const x = el.x ?? width / 2;
        const y = el.y ?? height / 2;

        if (el.type === "qr" || el.field === "QR_CODE") {
          const qrW = el.width || 280;
          const qrH = el.height || 280;
          const qrX = el.alignment === "center" ? x - qrW / 2 : x;
          const qrY = el.alignment === "center" ? y - qrH / 2 : y;

          // QR Border/Background Card
          ctx.fillStyle = "#FFFFFF";
          ctx.beginPath();
          ctx.roundRect(qrX - 10, qrY - 10, qrW + 20, qrH + 20, 16);
          ctx.fill();

          ctx.drawImage(qrImg, qrX, qrY, qrW, qrH);
        } else if (el.type === "text") {
          let textStr = el.text || "";

          // Replace Dynamic Field Variables
          textStr = textStr
            .replace(/\{\{GUEST_NAME\}\}/g, data.guestName)
            .replace(/\{\{INVITATION_TYPE\}\}/g, data.invitationType)
            .replace(/\{\{SEATS\}\}/g, String(data.seats))
            .replace(/\{\{INVITATION_NUMBER\}\}/g, data.invitationNumber)
            .replace(/\{\{EVENT_NAME\}\}/g, data.event.name)
            .replace(/\{\{HONOREE\}\}/g, data.event.honoree)
            .replace(/\{\{EVENT_DATE\}\}/g, data.event.date)
            .replace(/\{\{EVENT_TIME\}\}/g, data.event.time)
            .replace(/\{\{VENUE\}\}/g, data.event.venue)
            .replace(/\{\{DRESS_CODE\}\}/g, data.event.dressCode)
            .replace(/\{\{CATEGORY\}\}/g, data.category || "Guest")
            .replace(/\{\{CONTACT_1\}\}/g, data.event.contact1)
            .replace(/\{\{CONTACT_2\}\}/g, data.event.contact2);

          const fontSize = el.fontSize || 24;
          const fontFamily = el.fontFamily || "Georgia";
          const fontWeight = el.fontWeight || "normal";
          ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}, serif`;
          ctx.fillStyle = el.color || "#FFFFFF";
          ctx.textAlign = (el.alignment as CanvasTextAlign) || "center";
          ctx.globalAlpha = el.opacity ?? 1;

          ctx.fillText(textStr, x, y);
        }
        ctx.restore();
      }

      if (isMounted) {
        setLoading(false);
        if (onCanvasReady && canvas) {
          onCanvasReady(canvas);
        }
      }
    }

    renderCard();

    return () => {
      isMounted = false;
    };
  }, [data, onCanvasReady]);

  return (
    <div className="relative flex flex-col items-center justify-center overflow-hidden">
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-zinc-950/80 text-orange-400 text-sm font-medium z-10 rounded-xl">
          Rendering Luxury Invitation...
        </div>
      )}
      <canvas
        ref={canvasRef}
        style={{
          width: `${(data.template?.canvasJson?.width || 1080) * scale}px`,
          height: `${(data.template?.canvasJson?.height || 1350) * scale}px`,
        }}
        className="rounded-2xl shadow-2xl border border-orange-500/30 max-w-full"
      />
    </div>
  );
}

function getFallbackElements() {
  return [
    {
      type: "text",
      field: "EVENT_NAME",
      text: "{{EVENT_NAME}}",
      x: 540,
      y: 130,
      fontSize: 42,
      fontFamily: "Georgia",
      fontWeight: "bold",
      color: "#D8AD4D",
      alignment: "center",
    },
    {
      type: "text",
      field: "HONOREE",
      text: "Honoring {{HONOREE}}",
      x: 540,
      y: 190,
      fontSize: 26,
      fontFamily: "Times New Roman",
      color: "#E7C46F",
      alignment: "center",
    },
    {
      type: "text",
      text: "CORDIALLY INVITES YOU TO CELEBRATE WITH US",
      x: 540,
      y: 290,
      fontSize: 18,
      fontFamily: "Georgia",
      color: "#8E9A99",
      alignment: "center",
    },
    {
      type: "text",
      field: "GUEST_NAME",
      text: "{{GUEST_NAME}}",
      x: 540,
      y: 370,
      fontSize: 52,
      fontFamily: "Georgia",
      fontWeight: "bold",
      color: "#FFFFFF",
      alignment: "center",
    },
    {
      type: "text",
      field: "INVITATION_TYPE",
      text: "{{INVITATION_TYPE}} INVITATION • {{SEATS}} SEATS",
      x: 540,
      y: 440,
      fontSize: 24,
      fontFamily: "Arial",
      fontWeight: "bold",
      color: "#D8AD4D",
      alignment: "center",
    },
    {
      type: "qr",
      field: "QR_CODE",
      x: 540,
      y: 660,
      width: 280,
      height: 280,
      alignment: "center",
    },
    {
      type: "text",
      field: "INVITATION_NUMBER",
      text: "INV NO: {{INVITATION_NUMBER}}",
      x: 540,
      y: 840,
      fontSize: 20,
      fontFamily: "Courier New",
      fontWeight: "bold",
      color: "#E7C46F",
      alignment: "center",
    },
    {
      type: "text",
      field: "EVENT_DATE",
      text: "DATE: {{EVENT_DATE}} | TIME: {{EVENT_TIME}}",
      x: 540,
      y: 960,
      fontSize: 22,
      fontFamily: "Georgia",
      color: "#FFFFFF",
      alignment: "center",
    },
    {
      type: "text",
      field: "VENUE",
      text: "VENUE: {{VENUE}}",
      x: 540,
      y: 1020,
      fontSize: 22,
      fontFamily: "Georgia",
      color: "#FFFFFF",
      alignment: "center",
    },
    {
      type: "text",
      field: "DRESS_CODE",
      text: "DRESS CODE: {{DRESS_CODE}}",
      x: 540,
      y: 1080,
      fontSize: 20,
      fontFamily: "Georgia",
      fontWeight: "bold",
      color: "#D8AD4D",
      alignment: "center",
    },
    {
      type: "text",
      field: "CONTACT_1",
      text: "RSVP: {{CONTACT_1}} / {{CONTACT_2}}",
      x: 540,
      y: 1150,
      fontSize: 18,
      fontFamily: "Arial",
      color: "#8E9A99",
      alignment: "center",
    },
  ];
}
