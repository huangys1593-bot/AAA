"use client";

import type { CSSProperties } from "react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  clearAllConversations,
  getPrivacyContent,
  type PrivacyContent,
  type PrivacyInfoItem
} from "../../lib/api";

const privacyFallback: PrivacyInfoItem[] = [
  {
    title: "谨慎存放",
    body: "你的对话和上传内容仅用于当前分析，不向第三方展示或扩散。"
  },
  {
    title: "脱敏分析",
    body: "分析过程会尽量弱化个人身份信息，报告生成后只保留必要结果。"
  },
  {
    title: "拒绝第三方",
    body: "我们不会向任何第三方出售、共享或交换你的个人隐私数据。"
  }
];

const boundaryFallback = [
  "我们只使用你主动提供的内容完成当前分析，不鼓励任何骚扰、操控或报复性行为。",
  "你随时可以清空所有聊天记录，清除后的内容将无法恢复。"
];

export default function PrivacyClient() {
  const router = useRouter();
  const [content, setContent] = useState<PrivacyContent | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isClearing, setIsClearing] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function load() {
      try {
        const contentResult = await getPrivacyContent();
        if (!mounted) return;
        setContent(contentResult);
      } catch {
        if (!mounted) return;
        setContent(null);
      } finally {
        if (mounted) setIsLoading(false);
      }
    }

    void load();
    return () => {
      mounted = false;
    };
  }, []);

  async function handleClearAll() {
    const confirmed = window.confirm("确认清空所有聊天记录吗？删除后将无法恢复。");
    if (!confirmed) return;

    setIsClearing(true);
    try {
      await clearAllConversations();
    } catch {
      window.alert("清空失败，请稍后再试。");
    } finally {
      setIsClearing(false);
    }
  }

  const privacyItems = content?.privacy?.length ? content.privacy : privacyFallback;
  const boundaryItems = content?.boundaries?.length ? content.boundaries : boundaryFallback;

  return (
    <main style={styles.shell}>
      <header style={styles.header}>
        <button style={styles.backButton} onClick={() => router.push("/")} aria-label="返回首页">
          ←
        </button>
        <strong style={styles.headerTitle}>隐私与记录</strong>
        <span style={styles.headerPlaceholder} />
      </header>

      <section style={styles.introSection}>
        <div style={styles.shieldCircle}>🛡</div>
        <p style={styles.introTitle}>在这里，你的情绪与记忆是安全的。</p>
        <p style={styles.introCopy}>我们尊重每一段关系的私密，守护每一份脆弱。</p>
      </section>

      <section style={styles.section}>
        <h2 style={styles.sectionTitle}>我的内容</h2>
        <button style={{ ...styles.actionCard, opacity: isClearing ? 0.7 : 1 }} disabled={isClearing} onClick={() => void handleClearAll()}>
          <div style={styles.actionIcon}>✕</div>
          <div style={styles.actionTextGroup}>
            <strong style={styles.actionTitle}>清空所有聊天记录</strong>
          </div>
          <span aria-hidden="true" style={styles.rowArrow}>›</span>
        </button>
      </section>

      <section style={styles.section}>
        <h2 style={styles.sectionTitle}>隐私说明</h2>
        <div style={styles.privacyGrid}>
          {privacyItems.map((item, index) => (
            <article key={`${item.title}-${index}`} style={styles.infoCard}>
              <div style={styles.infoHeader}>
                <span style={styles.infoIcon}>{index === 0 ? "🔒" : index === 1 ? "◌" : "⌁"}</span>
                <strong style={styles.infoTitle}>{item.title}</strong>
              </div>
              <p style={styles.infoBody}>{item.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section style={styles.section}>
        <h2 style={styles.sectionTitle}>边界说明</h2>
        <div style={styles.boundaryPanel}>
          {boundaryItems.map((item, index) => (
            <div key={`${item}-${index}`} style={styles.boundaryRow}>
              <span style={styles.boundaryIcon}>i</span>
              <p style={styles.boundaryText}>{item}</p>
            </div>
          ))}
        </div>
      </section>

      {isLoading ? <p style={styles.loadingText}>正在加载...</p> : null}
    </main>
  );
}

const cardBase: CSSProperties = {
  border: "1px solid var(--border)",
  background: "rgba(255,255,255,0.94)",
  borderRadius: 24,
  boxShadow: "var(--shadow)"
};

const styles: Record<string, CSSProperties> = {
  shell: {
    maxWidth: 440,
    margin: "0 auto",
    minHeight: "100vh",
    padding: "18px 16px 28px",
    display: "grid",
    gap: 22
  },
  header: {
    display: "grid",
    gridTemplateColumns: "32px 1fr 32px",
    alignItems: "center"
  },
  backButton: {
    width: 32,
    height: 32,
    border: "none",
    background: "transparent",
    color: "var(--text)",
    fontSize: 20,
    cursor: "pointer"
  },
  headerTitle: {
    justifySelf: "center",
    fontSize: 17
  },
  headerPlaceholder: {
    width: 32,
    height: 32
  },
  introSection: {
    display: "grid",
    justifyItems: "center",
    gap: 10,
    paddingTop: 8
  },
  shieldCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    background: "rgba(240,244,248,0.95)",
    display: "grid",
    placeItems: "center",
    fontSize: 22,
    color: "#758596"
  },
  introTitle: {
    margin: 0,
    fontSize: 18,
    lineHeight: "28px",
    color: "var(--text)",
    fontWeight: 600,
    textAlign: "center"
  },
  introCopy: {
    margin: 0,
    fontSize: 14,
    lineHeight: "24px",
    color: "var(--text-muted)",
    textAlign: "center"
  },
  section: {
    display: "grid",
    gap: 12
  },
  sectionTitle: {
    margin: 0,
    fontSize: 14,
    fontWeight: 700,
    color: "var(--text)"
  },
  actionCard: {
    ...cardBase,
    display: "grid",
    gridTemplateColumns: "40px 1fr 20px",
    alignItems: "center",
    gap: 14,
    padding: "18px 18px",
    textAlign: "left",
    cursor: "pointer"
  },
  actionIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    background: "rgba(240,244,248,0.95)",
    display: "grid",
    placeItems: "center",
    color: "#7e8b98",
    fontSize: 15
  },
  actionTextGroup: {
    display: "grid",
    gap: 4
  },
  actionTitle: {
    fontSize: 16,
    color: "var(--text)"
  },
  rowArrow: {
    color: "#9cabb8",
    fontSize: 22,
    lineHeight: 1,
    justifySelf: "end"
  },
  privacyGrid: {
    display: "grid",
    gap: 12
  },
  infoCard: {
    ...cardBase,
    padding: "18px 18px 16px",
    background: "rgba(248,249,251,0.94)",
    display: "grid",
    gap: 10
  },
  infoHeader: {
    display: "flex",
    alignItems: "center",
    gap: 10
  },
  infoIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    background: "rgba(232,237,243,0.95)",
    display: "grid",
    placeItems: "center",
    fontSize: 14,
    color: "#7f8d9a"
  },
  infoTitle: {
    fontSize: 16,
    color: "var(--text)"
  },
  infoBody: {
    margin: 0,
    fontSize: 14,
    lineHeight: "24px",
    color: "var(--text-muted)"
  },
  boundaryPanel: {
    ...cardBase,
    padding: "8px 0",
    background: "rgba(255,255,255,0.94)"
  },
  boundaryRow: {
    display: "grid",
    gridTemplateColumns: "28px 1fr",
    gap: 12,
    alignItems: "start",
    padding: "14px 18px"
  },
  boundaryIcon: {
    width: 22,
    height: 22,
    borderRadius: 11,
    background: "rgba(240,244,248,0.95)",
    display: "grid",
    placeItems: "center",
    color: "#7f8d9a",
    fontSize: 12,
    fontWeight: 700,
    marginTop: 2
  },
  boundaryText: {
    margin: 0,
    fontSize: 14,
    lineHeight: "24px",
    color: "var(--text)"
  },
  loadingText: {
    margin: 0,
    color: "var(--text-muted)",
    fontSize: 13,
    textAlign: "center"
  }
};
