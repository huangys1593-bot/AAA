"use client";

import type { CSSProperties } from "react";
import { useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { getReport, type ReportPayload } from "../../../lib/api";

type NormalizedReport = {
  conversationId: string;
  leadConclusion: string;
  judgment: string;
  keyReminder: string;
  nextStep: string;
  why: string[];
  positiveSignals: string[];
  riskSignals: string[];
  suggestedActions: string[];
  notSuggestedActions: string[];
};

export default function ReportPage() {
  const params = useParams<{ reportId: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const reportId = params?.reportId ?? "";
  const [report, setReport] = useState<NormalizedReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    async function loadReport() {
      try {
        const result = await getReport(reportId);
        if (!mounted) return;
        setReport(normalizeReport(result.report));
      } catch {
        if (!mounted) return;
        setError("报告加载失败，请稍后再试。");
      }
    }

    void loadReport();

    return () => {
      mounted = false;
    };
  }, [reportId]);

  if (error) {
    return <main style={styles.loadingShell}>{error}</main>;
  }

  if (!report) {
    return <main style={styles.loadingShell}>正在加载报告...</main>;
  }

  const fallbackConversationId = searchParams?.get("conversationId") ?? "";
  const chatConversationId = report.conversationId || fallbackConversationId;
  const chatUrl = chatConversationId ? `/chat/${chatConversationId}` : "/";
  const showJudgmentBlock = !isNearDuplicate(report.leadConclusion, report.judgment);
  return (
    <main style={styles.shell}>
      <div style={styles.bgTopGlow} aria-hidden="true" />
      <div style={styles.bgBottomShape} aria-hidden="true" />
      <div style={styles.bgBottomGlow} aria-hidden="true" />

      <header style={styles.header}>
        <button style={styles.headerButton} onClick={() => router.push(chatUrl)}>←</button>
        <strong>这段关系的当前判断</strong>
        <span />
      </header>

      <p style={styles.desc}>这不是绝对结论，但能帮你先看清现在的状态。</p>

      <section style={styles.conclusionCard}>
        <span style={styles.conclusionKicker}>先说结论</span>
        <p style={styles.conclusionText}>{report.leadConclusion}</p>
      </section>

      <section style={styles.heroCard}>
        {showJudgmentBlock ? (
          <div style={{ ...styles.block, ...styles.heroSection }}>
            <span style={styles.kicker}>当前判断</span>
            <h1 style={styles.heroTitle}>{report.judgment}</h1>
          </div>
        ) : null}
        <div style={{ ...styles.block, ...styles.heroSection }}>
          <span style={styles.kicker}>最重要提醒</span>
          <p style={styles.strongText}>{report.keyReminder}</p>
        </div>
        <div style={{ ...styles.block, ...styles.heroSection, borderBottom: "none", paddingBottom: 0 }}>
          <span style={styles.kicker}>当前更建议</span>
          <p style={styles.copy}>{report.nextStep}</p>
        </div>
      </section>

      <section style={styles.section}>
        <h2 style={styles.sectionTitle}>我为什么会这样判断</h2>
        <ol style={styles.orderedList}>
          {report.why.map((item) => (
            <li key={item} style={styles.orderedListItem}>
              {item}
            </li>
          ))}
        </ol>
      </section>

      <section style={styles.signalGrid}>
        <div style={styles.signalCard}>
          <h3 style={styles.signalTitle}>积极信号</h3>
          <ul style={styles.bulletList}>
            {report.positiveSignals.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
        <div style={styles.signalCard}>
          <h3 style={styles.signalTitle}>风险信号</h3>
          <ul style={styles.bulletList}>
            {report.riskSignals.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </section>

      <section style={styles.adviceCard}>
        <h3 style={styles.signalTitle}>建议动作</h3>
        <ul style={styles.bulletList}>
          {report.suggestedActions.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>

      <section style={styles.warningCard}>
        <h3 style={styles.signalTitle}>不建议动作</h3>
        <ul style={styles.bulletList}>
          {report.notSuggestedActions.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>

      <button style={styles.primaryButton} onClick={() => router.push(chatUrl)}>
        继续问别急
      </button>
    </main>
  );
}

function normalizeReport(report: ReportPayload & Record<string, any>): NormalizedReport {
  return {
    conversationId: readText(report.conversationId ?? report.conversation_id, ""),
    leadConclusion: readText(report.leadConclusion ?? report.lead_conclusion ?? report.keyReminder ?? report.key_reminder),
    judgment: readText(report.judgment),
    keyReminder: readText(report.keyReminder ?? report.key_reminder),
    nextStep: readText(report.nextStep ?? report.next_step),
    why: readStringArray(report.why),
    positiveSignals: readStringArray(report.positiveSignals ?? report.positive_signals),
    riskSignals: readStringArray(report.riskSignals ?? report.risk_signals),
    suggestedActions: readStringArray(report.suggestedActions ?? report.suggested_actions),
    notSuggestedActions: readStringArray(report.notSuggestedActions ?? report.not_suggested_actions)
  };
}

function readText(value: unknown, fallback = "暂无内容") {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : fallback;
}

function readStringArray(value: unknown) {
  if (!Array.isArray(value)) {
    return ["暂无更多信息"];
  }

  const items = value
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter(Boolean);

  return items.length ? items : ["暂无更多信息"];
}

function normalizeCompareText(value: string) {
  return value.replace(/[，。！？；：、“”"'（）()\s]/g, "").trim();
}

function isNearDuplicate(a: string, b: string) {
  const left = normalizeCompareText(a);
  const right = normalizeCompareText(b);
  if (!left || !right) {
    return false;
  }

  if (left === right) {
    return true;
  }

  return left.includes(right) || right.includes(left);
}

const cardBase: CSSProperties = {
  background: "rgba(255,255,255,0.92)",
  borderRadius: 24,
  border: "1px solid var(--border)",
  boxShadow: "var(--shadow)"
};

const styles: Record<string, CSSProperties> = {
  shell: {
    position: "relative",
    overflow: "hidden",
    maxWidth: 440,
    margin: "0 auto",
    minHeight: "100dvh",
    padding: "18px 18px 24px",
    display: "grid",
    alignContent: "start",
    gap: 14,
    animation: "fadeInSoft 220ms var(--ease-out-soft)"
  },
  bgTopGlow: {
    position: "absolute",
    top: -16,
    left: -52,
    width: 300,
    height: 180,
    borderRadius: "50%",
    background: "radial-gradient(circle, rgba(223,234,244,0.58) 0%, rgba(223,234,244,0.14) 48%, rgba(223,234,244,0) 78%)",
    pointerEvents: "none",
    zIndex: 0
  },
  bgBottomShape: {
    position: "absolute",
    right: -118,
    bottom: -10,
    width: 220,
    height: 170,
    borderRadius: "46% 0 0 0",
    background: "linear-gradient(180deg, rgba(214,228,240,0.42) 0%, rgba(214,228,240,0.14) 100%)",
    pointerEvents: "none",
    zIndex: 0
  },
  bgBottomGlow: {
    position: "absolute",
    right: -68,
    bottom: 26,
    width: 220,
    height: 130,
    borderRadius: "50%",
    background: "radial-gradient(circle, rgba(219,233,244,0.34) 0%, rgba(219,233,244,0.08) 54%, rgba(219,233,244,0) 80%)",
    pointerEvents: "none",
    zIndex: 0
  },
  loadingShell: {
    minHeight: "100vh",
    display: "grid",
    placeItems: "center",
    color: "var(--text-muted)"
  },
  header: {
    position: "relative",
    zIndex: 1,
    display: "grid",
    gridTemplateColumns: "44px 1fr 44px",
    alignItems: "center",
    fontSize: 15,
    marginBottom: 2
  },
  headerButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    border: "1px solid rgba(255,255,255,0.66)",
    background: "rgba(255,255,255,0.82)",
    fontSize: 18,
    color: "#6f8092",
    cursor: "pointer",
    boxShadow: "0 8px 22px rgba(31, 41, 55, 0.06)"
  },
  desc: {
    position: "relative",
    zIndex: 1,
    color: "var(--text-muted)",
    lineHeight: "22px",
    fontSize: 14,
    fontWeight: 500,
    margin: 0,
    maxWidth: 312
  },
  conclusionCard: {
    ...cardBase,
    position: "relative",
    zIndex: 1,
    borderRadius: 28,
    padding: "20px 20px 18px",
    display: "grid",
    gap: 10,
    background: "linear-gradient(180deg, rgba(233,240,247,0.96), rgba(255,255,255,0.94))",
    border: "1px solid rgba(188,204,219,0.78)",
    animation: "cardRise 240ms var(--ease-spring)"
  },
  conclusionKicker: {
    color: "#5d7387",
    fontSize: 12,
    lineHeight: "18px",
    letterSpacing: "0.04em",
    fontWeight: 600
  },
  conclusionText: {
    margin: 0,
    color: "#1f2d3d",
    fontSize: 24,
    lineHeight: "36px",
    fontWeight: 700,
    letterSpacing: "-0.01em"
  },
  heroCard: {
    ...cardBase,
    position: "relative",
    zIndex: 1,
    borderRadius: 28,
    padding: 20,
    display: "grid",
    gap: 0,
    animation: "cardRise 300ms var(--ease-spring)"
  },
  block: {
    textAlign: "left"
  },
  heroSection: {
    paddingBottom: 12,
    borderBottom: "1px solid rgba(212,220,230,0.56)"
  },
  kicker: {
    color: "#9aa6b3",
    fontSize: 12,
    display: "inline-block",
    marginBottom: 6,
    letterSpacing: "0.04em",
    fontWeight: 600
  },
  heroTitle: {
    margin: 0,
    color: "#233140",
    fontWeight: 650,
    fontSize: 17,
    lineHeight: "28px",
    wordBreak: "break-word",
    overflowWrap: "anywhere"
  },
  strongText: {
    margin: 0,
    color: "#2a3949",
    fontWeight: 650,
    fontSize: 17,
    lineHeight: "28px",
    wordBreak: "break-word",
    overflowWrap: "anywhere"
  },
  copy: {
    margin: 0,
    color: "#425265",
    fontWeight: 550,
    fontSize: 17,
    lineHeight: "28px",
    wordBreak: "break-word",
    overflowWrap: "anywhere"
  },
  section: {
    position: "relative",
    zIndex: 1,
    paddingTop: 4
  },
  sectionTitle: {
    fontSize: 16,
    lineHeight: "26px",
    fontWeight: 700,
    margin: "0 0 10px"
  },
  orderedList: {
    margin: 0,
    paddingLeft: 20,
    display: "grid",
    gap: 8,
    lineHeight: "26px",
    fontSize: 15,
    fontWeight: 500,
    color: "var(--text)",
    overflowWrap: "anywhere"
  },
  orderedListItem: {
    paddingRight: 4
  },
  signalGrid: {
    position: "relative",
    zIndex: 1,
    display: "grid",
    gridTemplateColumns: "1fr",
    gap: 12
  },
  signalCard: {
    ...cardBase,
    padding: 18,
    animation: "fadeUpSoft 240ms var(--ease-out-soft)"
  },
  signalTitle: {
    margin: "0 0 10px",
    fontSize: 16,
    lineHeight: "26px",
    fontWeight: 700
  },
  bulletList: {
    margin: 0,
    paddingLeft: 18,
    display: "grid",
    gap: 8,
    lineHeight: "26px",
    fontSize: 15,
    fontWeight: 500,
    overflowWrap: "anywhere"
  },
  adviceCard: {
    ...cardBase,
    position: "relative",
    zIndex: 1,
    padding: 18,
    background: "rgba(241, 245, 248, 0.92)",
    animation: "fadeUpSoft 260ms var(--ease-out-soft)"
  },
  warningCard: {
    ...cardBase,
    position: "relative",
    zIndex: 1,
    padding: 18,
    background: "rgba(248, 246, 243, 0.92)",
    animation: "fadeUpSoft 280ms var(--ease-out-soft)"
  },
  primaryButton: {
    position: "relative",
    zIndex: 1,
    border: "none",
    borderRadius: 22,
    background: "#4f6071",
    color: "#fff",
    padding: "15px 18px",
    fontSize: 16,
    fontWeight: 600,
    cursor: "pointer",
    boxShadow: "0 14px 28px rgba(79, 96, 113, 0.16)",
    animation: "fadeUpSoft 300ms var(--ease-out-soft)"
  }
};
