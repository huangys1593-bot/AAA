"use client";

import type { CSSProperties } from "react";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { getAnalysisStatus } from "../../../../../lib/api";

export default function ProcessingPage() {
  const params = useParams<{ conversationId: string; analysisId: string }>();
  const router = useRouter();
  const conversationId = params?.conversationId ?? "";
  const analysisId = params?.analysisId ?? "";
  const [statusText, setStatusText] = useState("正在整理聊天内容");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const statusLines = ["正在整理聊天内容", "接下来会识别互动信号", "最后生成当前判断"];
    let statusIndex = 0;

    const lineTimer = setInterval(() => {
      statusIndex = (statusIndex + 1) % statusLines.length;
      if (!cancelled) setStatusText(statusLines[statusIndex]!);
    }, 1200);

    const poll = setInterval(async () => {
      try {
        const result = await getAnalysisStatus(analysisId);
        if (result.analysis_task.status === "completed") {
          clearInterval(poll);
          clearInterval(lineTimer);
          router.replace(`/chat/${conversationId}`);
        }
      } catch {
        if (!cancelled) {
          setError("分析状态获取失败，请稍后返回聊天页重试。");
        }
      }
    }, 1000);

    return () => {
      cancelled = true;
      clearInterval(poll);
      clearInterval(lineTimer);
    };
  }, [analysisId, conversationId, router]);

  return (
    <main style={styles.shell}>
      <header style={styles.header}>
        <button style={styles.headerButton} onClick={() => router.push(`/chat/${conversationId}`)}>×</button>
        <strong style={styles.headerTitle}>分析处理中</strong>
        <span />
      </header>

      <section style={styles.centerArea}>
        <div style={styles.ringOuter}>
          <div style={styles.ringMiddle}>
            <div style={styles.ringInner} />
          </div>
        </div>
        <h1 style={styles.title}>别急，我正在帮你整理</h1>
        <p style={styles.copy}>我会先看看互动节奏，再陪你理清下一步。</p>
      </section>

      <section style={styles.statusSection}>
        <div style={styles.statusBar}><div style={styles.statusFill} /></div>
        <p style={styles.statusText}>{statusText}</p>
        {error ? <p style={styles.error}>{error}</p> : null}
      </section>
    </main>
  );
}

const styles: Record<string, CSSProperties> = {
  shell: {
    maxWidth: 440,
    margin: "0 auto",
    minHeight: "100vh",
    padding: "18px 16px 24px",
    display: "grid",
    gridTemplateRows: "auto 1fr auto"
  },
  header: {
    display: "grid",
    gridTemplateColumns: "24px 1fr 24px",
    alignItems: "center",
    fontSize: 16
  },
  headerButton: {
    border: "none",
    background: "transparent",
    fontSize: 24,
    color: "var(--text-muted)",
    cursor: "pointer"
  },
  headerTitle: {
    textAlign: "center",
    color: "var(--text-muted)"
  },
  centerArea: {
    display: "grid",
    alignContent: "center",
    justifyItems: "center",
    gap: 18,
    textAlign: "center"
  },
  ringOuter: {
    width: 200,
    height: 200,
    borderRadius: 100,
    border: "1px solid rgba(127, 147, 167, 0.16)",
    display: "grid",
    placeItems: "center"
  },
  ringMiddle: {
    width: 136,
    height: 136,
    borderRadius: 68,
    background: "rgba(127, 147, 167, 0.08)",
    display: "grid",
    placeItems: "center"
  },
  ringInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
    background: "rgba(127, 147, 167, 0.14)"
  },
  title: {
    margin: 0,
    fontSize: 34,
    lineHeight: "44px"
  },
  copy: {
    margin: 0,
    color: "var(--text-muted)",
    lineHeight: "28px"
  },
  statusSection: {
    display: "grid",
    gap: 14,
    marginBottom: 36
  },
  statusBar: {
    height: 2,
    background: "rgba(127, 147, 167, 0.18)",
    borderRadius: 1,
    overflow: "hidden"
  },
  statusFill: {
    width: "38%",
    height: "100%",
    background: "var(--primary)"
  },
  statusText: {
    textAlign: "center",
    color: "var(--text)",
    margin: 0
  },
  error: {
    textAlign: "center",
    color: "#b94a48",
    margin: 0
  }
};

