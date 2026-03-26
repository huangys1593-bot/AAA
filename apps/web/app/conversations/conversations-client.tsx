"use client";

import type { CSSProperties } from "react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { listConversations, type ConversationListItem } from "../../lib/api";

export default function ConversationsClient() {
  const [items, setItems] = useState<ConversationListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    async function load() {
      try {
        const result = await listConversations();
        if (!mounted) return;
        setItems(result.conversations);
      } catch {
        if (!mounted) return;
        setError("最近会话加载失败，请稍后再试。");
      } finally {
        if (mounted) setIsLoading(false);
      }
    }

    void load();

    return () => {
      mounted = false;
    };
  }, []);

  return (
    <main style={styles.shell}>
      <header style={styles.header}>
        <Link href="/privacy" style={styles.backLink}>←</Link>
        <strong>最近会话</strong>
        <span />
      </header>

      <p style={styles.desc}>这里保留了你最近聊过的话题，点进去就可以继续说。</p>

      {isLoading ? <p style={styles.desc}>正在加载...</p> : null}
      {error ? <p style={styles.error}>{error}</p> : null}
      {!isLoading && !error && items.length === 0 ? (
        <div style={styles.emptyCard}>还没有会话记录，你可以先从首页开始。</div>
      ) : null}

      <section style={styles.list}>
        {items.map((item) => (
          <Link key={item.id} href={`/chat/${item.id}`} style={styles.item}>
            <div style={styles.itemText}>
              <strong style={styles.itemTitle}>{item.title ?? "继续之前的话题"}</strong>
              <p style={styles.itemPreview}>{item.preview}</p>
              <span style={styles.itemMeta}>最近更新：{new Date(item.updated_at).toLocaleString("zh-CN")}</span>
            </div>
            <span style={styles.chevron}>›</span>
          </Link>
        ))}
      </section>
    </main>
  );
}

const styles: Record<string, CSSProperties> = {
  shell: {
    maxWidth: 440,
    margin: "0 auto",
    minHeight: "100vh",
    padding: "18px 16px 24px"
  },
  header: {
    display: "grid",
    gridTemplateColumns: "24px 1fr 24px",
    alignItems: "center",
    fontSize: 16,
    marginBottom: 18
  },
  backLink: {
    color: "inherit",
    textDecoration: "none"
  },
  desc: {
    color: "var(--text-muted)",
    marginBottom: 18,
    lineHeight: "24px"
  },
  error: {
    color: "#b94a48",
    marginBottom: 18
  },
  emptyCard: {
    border: "1px solid var(--border)",
    background: "rgba(255,255,255,0.9)",
    borderRadius: 22,
    padding: "18px 20px",
    boxShadow: "var(--shadow)",
    color: "var(--text-muted)"
  },
  list: {
    display: "grid",
    gap: 12
  },
  item: {
    border: "1px solid var(--border)",
    background: "rgba(255,255,255,0.92)",
    borderRadius: 22,
    padding: "16px 18px",
    boxShadow: "var(--shadow)",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    textDecoration: "none",
    color: "var(--text)"
  },
  itemText: {
    display: "grid",
    gap: 6
  },
  itemTitle: {
    fontSize: 15
  },
  itemPreview: {
    margin: 0,
    color: "var(--text)",
    lineHeight: "24px"
  },
  itemMeta: {
    fontSize: 12,
    color: "var(--text-muted)"
  },
  chevron: {
    color: "var(--text-muted)",
    fontSize: 20
  }
};
