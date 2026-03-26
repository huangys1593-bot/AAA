import type { CSSProperties } from "react";
import Link from "next/link";
import { requireSession } from "../lib/session";

const prompts = [
  "他突然不回我了，这说明什么？",
  "我现在该不该联系他？",
  "我想先说说"
];

function withScenario(path: string, scenario?: string) {
  if (!scenario) return path;
  const separator = path.includes("?") ? "&" : "?";
  return `${path}${separator}scenario=${encodeURIComponent(scenario)}`;
}

export default async function HomePage({
  searchParams
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireSession();
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const scenarioValue = resolvedSearchParams?.scenario;
  const scenario = Array.isArray(scenarioValue) ? scenarioValue[0] : scenarioValue;

  return (
    <main style={styles.shell}>
      <div style={styles.bgTopGlow} aria-hidden="true" />
      <div style={styles.bgBottomShape} aria-hidden="true" />
      <div style={styles.bgBottomGlow} aria-hidden="true" />

      <section style={styles.header}>
        <div>
          <h1 style={styles.brand}>别急</h1>
          <p style={styles.subtitle}>陪你慢慢理清这段关系</p>
        </div>
        <Link href={withScenario("/privacy", scenario)} style={styles.iconCircle} aria-label="隐私与记录">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="3.2" />
            <path d="M19.4 15a1 1 0 0 0 .2 1.1l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1 1 0 0 0-1.1-.2 1 1 0 0 0-.6.9V20a2 2 0 1 1-4 0v-.2a1 1 0 0 0-.7-.9 1 1 0 0 0-1 .2l-.2.1a2 2 0 1 1-2.8-2.8l.1-.1a1 1 0 0 0 .2-1.1 1 1 0 0 0-.9-.6H4a2 2 0 1 1 0-4h.2a1 1 0 0 0 .9-.7 1 1 0 0 0-.2-1l-.1-.2a2 2 0 1 1 2.8-2.8l.1.1a1 1 0 0 0 1.1.2 1 1 0 0 0 .6-.9V4a2 2 0 1 1 4 0v.2a1 1 0 0 0 .7.9 1 1 0 0 0 1-.2l.2-.1a2 2 0 1 1 2.8 2.8l-.1.1a1 1 0 0 0-.2 1.1 1 1 0 0 0 .9.6H20a2 2 0 1 1 0 4h-.2a1 1 0 0 0-.9.7Z" />
          </svg>
        </Link>
      </section>

      <section style={styles.heroPanel}>
        <div style={styles.heroContent}>
          <h2 style={styles.hero}>我在。你先说。</h2>
          <p style={styles.bodyText}>你可以把最近最难受、最想不通的那件事告诉我。我会慢慢理解你，也帮你理清下一步。</p>
          <p style={styles.capabilityCopy}>也能帮你看聊天，判断下一步。</p>
        </div>

        <div style={styles.promptSection}>
          <p style={styles.promptLabel}>你也可以这样说</p>
          <div style={styles.promptList}>
            {prompts.map((prompt, index) => (
              <Link
                key={prompt}
                href={withScenario(`/chat/new?prompt=${encodeURIComponent(prompt)}`, scenario)}
                style={{
                  ...styles.promptItem,
                  ...(index === prompts.length - 1 ? styles.promptItemLast : undefined)
                }}
              >
                <span>{prompt}</span>
                <span style={styles.promptArrow} aria-hidden="true">›</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <Link href={withScenario("/chat/new", scenario)} style={styles.entryBar}>
        <span style={styles.entryPlaceholder}>你可以先说，刚刚发生了什么</span>
        <span style={styles.sendCircle} aria-hidden="true">→</span>
      </Link>

      <p style={styles.privacyHint}>内容默认仅自己可见，可随时删除</p>
    </main>
  );
}

const styles: Record<string, CSSProperties> = {
  shell: {
    position: "relative",
    overflow: "hidden",
    maxWidth: 440,
    margin: "0 auto",
    minHeight: "100dvh",
    padding: "16px 20px 10px",
    display: "grid",
    alignContent: "start"
  },
  bgTopGlow: {
    position: "absolute",
    top: -8,
    left: -44,
    width: 280,
    height: 150,
    borderRadius: "50%",
    background: "radial-gradient(circle, rgba(223,234,244,0.62) 0%, rgba(223,234,244,0.16) 48%, rgba(223,234,244,0) 78%)",
    pointerEvents: "none",
    zIndex: 0,
    animation: "fadeInSoft 380ms ease-out"
  },
  bgBottomShape: {
    position: "absolute",
    right: -116,
    bottom: -10,
    width: 210,
    height: 160,
    borderRadius: "46% 0 0 0",
    background: "linear-gradient(180deg, rgba(214,228,240,0.48) 0%, rgba(214,228,240,0.16) 100%)",
    pointerEvents: "none",
    zIndex: 0
  },
  bgBottomGlow: {
    position: "absolute",
    right: -56,
    bottom: 14,
    width: 220,
    height: 120,
    borderRadius: "50%",
    background: "radial-gradient(circle, rgba(219,233,244,0.42) 0%, rgba(219,233,244,0.1) 52%, rgba(219,233,244,0) 78%)",
    pointerEvents: "none",
    zIndex: 0
  },
  header: {
    position: "relative",
    zIndex: 1,
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 6,
    animation: "fadeUpSoft 280ms ease-out"
  },
  brand: {
    margin: 0,
    fontSize: 26,
    lineHeight: "34px"
  },
  subtitle: {
    margin: "6px 0 0",
    color: "var(--text-muted)",
    fontSize: 14
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    background: "rgba(255,255,255,0.82)",
    color: "#6f8092",
    display: "grid",
    placeItems: "center",
    boxShadow: "0 8px 22px rgba(31, 41, 55, 0.06)",
    border: "1px solid rgba(255,255,255,0.66)"
  },
  heroPanel: {
    position: "relative",
    zIndex: 1,
    marginTop: 20,
    background: "linear-gradient(180deg, rgba(255,255,255,0.96) 0%, rgba(255,255,255,0.92) 100%)",
    borderRadius: 30,
    padding: "28px 24px 18px",
    boxShadow: "0 18px 46px rgba(31, 41, 55, 0.07)",
    border: "1px solid rgba(255,255,255,0.68)",
    display: "grid",
    gap: 16,
    backdropFilter: "blur(8px)",
    animation: "fadeUpSoft 360ms ease-out"
  },
  heroContent: {
    display: "grid",
    gap: 12
  },
  hero: {
    margin: 0,
    fontSize: 26,
    lineHeight: "36px",
    letterSpacing: "-0.03em"
  },
  bodyText: {
    margin: 0,
    color: "var(--text)",
    fontSize: 15,
    lineHeight: "28px"
  },
  capabilityCopy: {
    margin: 0,
    color: "#7f8d9c",
    fontSize: 14,
    lineHeight: "24px"
  },
  promptSection: {
    display: "grid",
    gap: 10,
    paddingTop: 14,
    borderTop: "1px solid rgba(127, 147, 167, 0.08)"
  },
  promptLabel: {
    color: "var(--text-muted)",
    fontSize: 14,
    margin: 0
  },
  promptList: {
    display: "grid",
    gap: 0
  },
  promptItem: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    padding: "12px 2px",
    fontSize: 16,
    lineHeight: "28px",
    borderBottom: "1px solid rgba(127, 147, 167, 0.07)",
    color: "var(--text)"
  },
  promptItemLast: {
    borderBottom: "none"
  },
  promptArrow: {
    color: "#c3ccd6",
    fontSize: 18,
    lineHeight: 1,
    transform: "translateY(-1px)"
  },
  entryBar: {
    position: "relative",
    zIndex: 1,
    marginTop: 14,
    background: "rgba(255,255,255,0.92)",
    borderRadius: 26,
    padding: "12px 12px 12px 18px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 14,
    border: "1px solid rgba(255,255,255,0.7)",
    boxShadow: "0 16px 34px rgba(31, 41, 55, 0.07)",
    animation: "fadeUpSoft 460ms ease-out"
  },
  entryPlaceholder: {
    color: "#a0acb8",
    fontSize: 15
  },
  sendCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    background: "#2f3640",
    color: "#fff",
    display: "grid",
    placeItems: "center",
    fontSize: 22,
    boxShadow: "0 10px 24px rgba(47, 54, 64, 0.18)"
  },
  privacyHint: {
    position: "relative",
    zIndex: 1,
    marginTop: 8,
    textAlign: "center",
    color: "#a8b1bc",
    fontSize: 12.5,
    animation: "fadeInSoft 520ms ease-out"
  }
};
