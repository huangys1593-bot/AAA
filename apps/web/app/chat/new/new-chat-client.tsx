"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createConversation, getLatestConversation } from "../../../lib/api";

const PENDING_PROMPT_KEY = "bieji:pending-prompt";

function withScenario(path: string, scenario?: string | null) {
  if (!scenario) return path;
  const separator = path.includes("?") ? "&" : "?";
  return `${path}${separator}scenario=${encodeURIComponent(scenario)}`;
}

export default function NewChatClient({ prompt, scenario }: { prompt: string | null; scenario: string | null }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    async function bootstrapConversation() {
      if (prompt && typeof window !== "undefined") {
        window.sessionStorage.setItem(PENDING_PROMPT_KEY, prompt);
      }

      try {
        const latest = await getLatestConversation();
        if (!mounted) return;

        if (latest.conversation?.id) {
          router.replace(withScenario(`/chat/${latest.conversation.id}`, scenario));
          return;
        }
      } catch {
        // Fall through to create a new conversation.
      }

      try {
        const entrySource = prompt ? "quick_prompt" : "home_input";
        const result = await createConversation(entrySource);
        if (!mounted) return;

        router.replace(withScenario(`/chat/${result.conversation.id}`, scenario));
      } catch {
        if (mounted) {
          setError("现在暂时进不去对话，你可以稍后再试。");
        }
      }
    }

    void bootstrapConversation();

    return () => {
      mounted = false;
    };
  }, [prompt, router, scenario]);

  if (error) {
    return (
      <main
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          padding: "24px",
          background: "#f7f5f1"
        }}
      >
        <section
          style={{
            width: "100%",
            maxWidth: 360,
            background: "rgba(255,255,255,0.92)",
            borderRadius: 28,
            padding: "28px 24px",
            boxShadow: "0 16px 40px rgba(31, 41, 55, 0.08)",
            border: "1px solid rgba(127, 147, 167, 0.12)",
            display: "grid",
            gap: 18,
            textAlign: "center"
          }}
        >
          <div style={{ display: "grid", gap: 10 }}>
            <h1 style={{ margin: 0, fontSize: 26, lineHeight: "34px", color: "#1f2937" }}>先别急</h1>
            <p style={{ margin: 0, color: "#6f7f91", fontSize: 15, lineHeight: "26px" }}>{error}</p>
          </div>
          <div style={{ display: "grid", gap: 10 }}>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{
                border: "none",
                borderRadius: 999,
                padding: "14px 18px",
                background: "#2f3640",
                color: "#fff",
                fontSize: 15,
                cursor: "pointer"
              }}
            >
              再试一次
            </button>
            <Link
              href={withScenario("/", scenario)}
              style={{
                borderRadius: 999,
                padding: "13px 18px",
                border: "1px solid rgba(127, 147, 167, 0.14)",
                color: "#6f7f91",
                fontSize: 15,
                background: "rgba(255,255,255,0.78)"
              }}
            >
              回到首页
            </Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        color: "#5f6e7d"
      }}
    >
      正在进入对话...
    </main>
  );
}
