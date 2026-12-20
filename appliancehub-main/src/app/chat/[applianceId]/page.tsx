"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { ApplianceChat } from "@/components/ui/appliance-chat";
import { VerifiedGuides } from "@/components/ui/verified-guides";
import { apiClient } from "@/lib/api-client";
import type { AiChatConfig } from "@/types/chat";

function hexToRgb(hex: string) {
  const h = hex.replace("#", "");
  return { r: parseInt(h.slice(0,2),16), g: parseInt(h.slice(2,4),16), b: parseInt(h.slice(4,6),16) };
}
function brandTintedBg(hex: string) {
  const {r,g,b} = hexToRgb(hex);
  return `rgb(${Math.round(r*0.04+248*0.96)},${Math.round(g*0.04+250*0.96)},${Math.round(b*0.04+255*0.96)})`;
}

export default function PublicChatPage() {
  const params = useParams();
  const applianceId = params?.applianceId as string;
  const [config, setConfig] = useState<AiChatConfig | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!applianceId) return;
    (async () => {
      try {
        const data = await apiClient.recordScanAndGetConfig(applianceId) as AiChatConfig;
        setConfig(data);
      } catch {
        try {
          const data = await apiClient.getChatbotConfig(applianceId) as AiChatConfig;
          setConfig(data);
        } catch (e) {
          setError("Could not load chatbot. Please check the link and try again.");
        }
      }
    })();
  }, [applianceId]);

  if (error) {
    return (
      <div className="h-dvh w-full flex items-center justify-center" style={{ background: "#F8FAFF" }}>
        <div className="text-center p-8 max-w-sm">
          <div className="text-4xl mb-4">⚠️</div>
          <p className="text-slate-600 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  if (!config) {
    const loadColor = "#4F46E5";
    return (
      <div className="h-dvh w-full flex items-center justify-center" style={{ background: "#f8fafc" }}>
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-2xl flex items-center justify-center animate-pulse"
            style={{ background: `linear-gradient(135deg, ${loadColor}, #6366f1)` }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" stroke="white" strokeWidth="2"/>
              <path d="M12 8v4l3 3" stroke="white" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </div>
          <p className="text-sm text-slate-400 font-medium">Loading assistant…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-dvh w-full overflow-hidden supports-[height:100dvh]:h-dvh" style={{ background: "#f8fafc" }}>
      <ApplianceChat
        applianceId={applianceId}
        color={config.color}
        botName={config.bot_name}
        botWelcome={config.bot_welcome}
        botTone={config.bot_tone}
        applianceImage={(config as any).image_url ?? null}
        applianceName={config.appliance_name}
        showHeader={true}
      />
      <VerifiedGuides applianceId={applianceId} />
    </div>
  );
}
