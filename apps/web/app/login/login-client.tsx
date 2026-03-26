"use client";

import type { CSSProperties } from "react";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { login, sendCode } from "../../lib/api";

export default function LoginClient() {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const canSendCode = useMemo(() => /^1\d{10}$/.test(phone.trim()) && !isSendingCode, [phone, isSendingCode]);
  const canLogin = useMemo(
    () => /^1\d{10}$/.test(phone.trim()) && code.trim().length > 0 && !isLoggingIn,
    [phone, code, isLoggingIn]
  );

  async function handleSendCode() {
    if (!canSendCode) return;

    setIsSendingCode(true);
    setError(null);
    setMessage(null);

    try {
      const result = await sendCode(phone.trim());
      setMessage(result.message);
    } catch {
      setError("验证码发送失败，请稍后再试。");
    } finally {
      setIsSendingCode(false);
    }
  }

  async function handleLogin() {
    if (!canLogin) return;

    setIsLoggingIn(true);
    setError(null);
    setMessage(null);

    try {
      const result = await login(phone.trim(), code.trim());
      document.cookie = `bieji_token=${encodeURIComponent(result.token)}; path=/; max-age=${60 * 60 * 24 * 14}`;
      router.replace("/");
    } catch {
      setError("登录失败，请稍后再试。");
    } finally {
      setIsLoggingIn(false);
    }
  }

  return (
    <main style={styles.shell}>
      <button type="button" style={styles.backButton} onClick={() => router.push("/")}>
        ←
      </button>

      <div style={styles.brandLine} />

      <section style={styles.header}>
        <h1 style={styles.title}>先登录一下</h1>
        <p style={styles.subtitle}>方便把你的记录留给你自己</p>
      </section>

      <section style={styles.formSection}>
        <label style={styles.label}>
          手机号
          <input
            style={styles.input}
            placeholder="11 位手机号码"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
          />
        </label>

        <label style={styles.label}>
          验证码
          <div style={styles.codeRow}>
            <input
              style={{ ...styles.input, marginTop: 0 }}
              placeholder="输入验证码"
              value={code}
              onChange={(event) => setCode(event.target.value)}
            />
            <button
              type="button"
              style={{ ...styles.codeButton, opacity: canSendCode ? 1 : 0.6 }}
              onClick={() => void handleSendCode()}
              disabled={!canSendCode}
            >
              {isSendingCode ? "发送中..." : "获取验证码"}
            </button>
          </div>
        </label>

        <p style={styles.privacyHint}>内容默认仅自己可见，可随时删除</p>
        {message ? <p style={styles.message}>{message}</p> : null}
        {error ? <p style={styles.error}>{error}</p> : null}
      </section>

      <button
        type="button"
        style={{ ...styles.primaryButton, opacity: canLogin ? 1 : 0.7 }}
        onClick={() => void handleLogin()}
        disabled={!canLogin}
      >
        登录并开始 →
      </button>

      <footer style={styles.footer}>
        <span>隐私说明</span>
        <span>|</span>
        <span>用户协议</span>
      </footer>
    </main>
  );
}

const styles: Record<string, CSSProperties> = {
  shell: {
    maxWidth: 440,
    margin: "0 auto",
    minHeight: "100vh",
    padding: "24px 20px 32px",
    display: "grid",
    alignContent: "start",
    gap: 24
  },
  backButton: {
    width: 28,
    border: "none",
    background: "transparent",
    fontSize: 22,
    cursor: "pointer",
    color: "var(--text-muted)"
  },
  brandLine: {
    width: 64,
    height: 4,
    borderRadius: 2,
    background: "rgba(127, 147, 167, 0.18)"
  },
  header: {
    display: "grid",
    gap: 12
  },
  title: {
    margin: 0,
    fontSize: 30,
    lineHeight: "38px"
  },
  subtitle: {
    margin: 0,
    color: "var(--text-muted)",
    fontSize: 18,
    lineHeight: "28px"
  },
  formSection: {
    display: "grid",
    gap: 20
  },
  label: {
    display: "grid",
    gap: 10,
    color: "var(--text-muted)",
    fontSize: 14
  },
  input: {
    width: "100%",
    borderRadius: 24,
    border: "1px solid var(--border)",
    background: "rgba(255,255,255,0.92)",
    padding: "16px 18px",
    marginTop: 4
  },
  codeRow: {
    display: "grid",
    gridTemplateColumns: "1fr 132px",
    gap: 12,
    alignItems: "center"
  },
  codeButton: {
    borderRadius: 22,
    border: "none",
    background: "rgba(127, 147, 167, 0.18)",
    color: "#4f6376",
    padding: "15px 12px",
    cursor: "pointer"
  },
  privacyHint: {
    margin: 0,
    color: "#98a3af",
    fontSize: 14
  },
  message: {
    margin: 0,
    color: "#4f6376"
  },
  error: {
    margin: 0,
    color: "#b94a48"
  },
  primaryButton: {
    border: "none",
    borderRadius: 28,
    background: "var(--primary)",
    color: "#fff",
    padding: "18px 20px",
    fontSize: 18,
    cursor: "pointer"
  },
  footer: {
    display: "flex",
    justifyContent: "center",
    gap: 12,
    color: "#98a3af",
    fontSize: 14
  }
};
