import { Injectable, Logger } from "@nestjs/common";

type OcrInput = {
  buffer: Buffer;
  fileName?: string;
};

type BaiduOcrLine = {
  words: string;
  location?: {
    left?: number;
    top?: number;
    width?: number;
    height?: number;
  };
};

type PositionedLine = {
  text: string;
  left: number;
  top: number;
  width: number;
  height: number;
  right: number;
  centerX: number;
};

type ChatRow = {
  text: string;
  top: number;
  left: number;
  right: number;
  width: number;
  centerX: number;
};

type SpeakerLabel = "用户" | "对方" | "待确认";

export type OcrResult = {
  parsedText: string;
  provider: string;
  metadata?: Record<string, unknown>;
};

@Injectable()
export class UploadsOcrService {
  private readonly logger = new Logger(UploadsOcrService.name);
  private readonly baiduTokenCache = new Map<string, { token: string; expiresAt: number }>();

  async extractTextFromImage({ buffer, fileName }: OcrInput): Promise<OcrResult> {
    const provider = this.getProvider();

    if (provider === "baidu") {
      const result = await this.tryBaiduOcr(buffer, fileName);
      if (result) {
        return result;
      }
    }

    return this.buildMockResult(fileName);
  }

  private getProvider() {
    const provider = (process.env.OCR_PROVIDER ?? "mock").trim().toLowerCase();
    return provider === "baidu" ? "baidu" : "mock";
  }

  private async tryBaiduOcr(buffer: Buffer, fileName?: string): Promise<OcrResult | null> {
    const apiKey = process.env.BAIDU_OCR_API_KEY?.trim();
    const secretKey = process.env.BAIDU_OCR_SECRET_KEY?.trim();

    if (!apiKey || !secretKey) {
      this.logger.warn("OCR_PROVIDER=baidu but credentials are missing, fallback to mock OCR");
      return null;
    }

    try {
      const accessToken = await this.getBaiduAccessToken(apiKey, secretKey);
      const response = await fetch(
        `https://aip.baidubce.com/rest/2.0/ocr/v1/general?access_token=${accessToken}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded"
          },
          body: new URLSearchParams({
            image: buffer.toString("base64"),
            detect_direction: "true",
            paragraph: "false",
            probability: "false"
          })
        }
      );

      if (!response.ok) {
        const text = await response.text();
        this.logger.warn(`Baidu OCR request failed (${response.status}), fallback to mock OCR: ${text}`);
        return null;
      }

      const data = (await response.json()) as { words_result?: BaiduOcrLine[] };
      const lines = Array.isArray(data.words_result) ? data.words_result : [];
      const transcript = this.buildTranscriptFromOcr(lines);

      if (!transcript.trim()) {
        this.logger.warn("Baidu OCR returned no stable transcript after cleanup, fallback to mock OCR");
        return null;
      }

      return {
        parsedText: transcript,
        provider: "baidu",
        metadata: {
          fileName: fileName ?? null,
          rawLineCount: lines.length,
          mode: "ocr"
        }
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.warn(`Baidu OCR failed, fallback to mock OCR: ${message}`);
      return null;
    }
  }

  private async getBaiduAccessToken(apiKey: string, secretKey: string) {
    const cacheKey = `${apiKey}:${secretKey}`;
    const cached = this.baiduTokenCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now() + 30_000) {
      return cached.token;
    }

    const response = await fetch("https://aip.baidubce.com/oauth/2.0/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: new URLSearchParams({
        grant_type: "client_credentials",
        client_id: apiKey,
        client_secret: secretKey
      })
    });

    if (!response.ok) {
      throw new Error(`Baidu token request failed (${response.status})`);
    }

    const data = (await response.json()) as { access_token?: string; expires_in?: number };
    if (!data.access_token) {
      throw new Error("Baidu token response missing access_token");
    }

    this.baiduTokenCache.set(cacheKey, {
      token: data.access_token,
      expiresAt: Date.now() + Math.max((data.expires_in ?? 0) - 60, 60) * 1000
    });

    return data.access_token;
  }

  private buildMockResult(fileName?: string): OcrResult {
    const displayName = this.extractMeaningfulName(fileName);

    return {
      parsedText: [
        "[[OCR_UNAVAILABLE]]",
        "当前环境还没接入可稳定使用的真实 OCR，暂时无法可靠识别截图里的聊天内容。",
        displayName ? `已收到截图：${displayName}` : "已收到聊天截图。",
        "建议先改用“粘贴聊天文字”，或接入真实 OCR 后再分析截图。"
      ].join("\n"),
      provider: "mock",
      metadata: {
        fileName: fileName ?? null,
        mode: "mock"
      }
    };
  }

  private extractMeaningfulName(fileName?: string) {
    if (!fileName) {
      return "";
    }

    return fileName.replace(/\.[^.]+$/, "").trim();
  }

  private buildTranscriptFromOcr(lines: BaiduOcrLine[]) {
    const positionedLines = lines
      .map((line) => this.toPositionedLine(line))
      .filter((line): line is PositionedLine => Boolean(line))
      .map((line) => ({ ...line, text: this.normalizeLineText(line.text) }))
      .filter((line) => Boolean(line.text))
      .sort((a, b) => {
        if (Math.abs(a.top - b.top) > 10) {
          return a.top - b.top;
        }

        return a.left - b.left;
      });

    if (!positionedLines.length) {
      return "";
    }

    const bounds = this.getTranscriptBounds(positionedLines);
    const filteredLines = positionedLines.filter((line) => !this.shouldIgnorePositionedLine(line, bounds));
    const rows = this.buildRows(filteredLines, bounds.maxRight);

    if (!rows.length) {
      return "";
    }

    const minCenter = Math.min(...rows.map((row) => row.centerX));
    const maxCenter = Math.max(...rows.map((row) => row.centerX));
    const spread = maxCenter - minCenter;
    const split = minCenter + spread / 2;
    const threshold = Math.max(38, spread * 0.15);

    const explicitLines: Array<{ speaker: Exclude<SpeakerLabel, "待确认">; text: string }> = [];
    const uncertainLines: string[] = [];

    for (const row of rows) {
      const cleanText = this.redactSensitiveFragments(row.text);
      if (!cleanText || this.shouldIgnoreLine(cleanText) || this.looksLikeGarbage(cleanText)) {
        continue;
      }

      const speaker = this.classifySpeaker(row, bounds.maxRight, split, threshold);
      if (speaker === "待确认") {
        if (this.looksLikeChatLine(cleanText)) {
          uncertainLines.push(cleanText);
        }
        continue;
      }

      explicitLines.push({ speaker, text: cleanText });
    }

    if (!explicitLines.length && !uncertainLines.length) {
      return "";
    }

    const explicitSpeakerCount = new Set(explicitLines.map((item) => item.speaker)).size;

    if (explicitLines.length < 2 || explicitSpeakerCount < 2) {
      return [
        "以下是从截图里提取出的可疑似聊天内容：",
        "当前还不能稳定分清“用户”和“对方”的说话顺序，请你在分析前先手动校对。",
        "",
        ...explicitLines.map((item) => `${item.speaker}：${item.text}`),
        ...uncertainLines.map((item) => `待确认：${item}`)
      ].join("\n");
    }

    return [
      "以下是从聊天截图里整理出的文本：",
      "我已经尽量忽略状态栏、时间条、背景图文字、系统提示和验证码等噪音；敏感内容已做脱敏。",
      "",
      ...explicitLines.map((item) => `${item.speaker}：${item.text}`),
      ...(uncertainLines.length
        ? ["", "以下内容主体暂不明确，只作弱参考：", ...uncertainLines.map((item) => `待确认：${item}`)]
        : [])
    ].join("\n");
  }

  private getTranscriptBounds(lines: PositionedLine[]) {
    return {
      minTop: Math.min(...lines.map((line) => line.top)),
      maxBottom: Math.max(...lines.map((line) => line.top + line.height)),
      maxRight: Math.max(...lines.map((line) => line.right)),
      minLeft: Math.min(...lines.map((line) => line.left))
    };
  }

  private buildRows(lines: PositionedLine[], maxWidth: number) {
    const rows: ChatRow[] = [];

    for (const line of lines) {
      const last = rows[rows.length - 1];
      if (
        last &&
        Math.abs(last.top - line.top) <= 20 &&
        Math.abs(last.centerX - line.centerX) <= Math.max(76, maxWidth * 0.18)
      ) {
        last.text = `${last.text} ${line.text}`.replace(/\s+/g, " ").trim();
        last.left = Math.min(last.left, line.left);
        last.right = Math.max(last.right, line.right);
        last.width = last.right - last.left;
        last.centerX = last.left + last.width / 2;
        continue;
      }

      rows.push({
        text: line.text,
        top: line.top,
        left: line.left,
        right: line.right,
        width: line.width,
        centerX: line.centerX
      });
    }

    return rows.filter((row) => this.looksLikeChatLine(row.text));
  }

  private toPositionedLine(line: BaiduOcrLine): PositionedLine | null {
    const text = line.words?.replace(/\s+/g, " ").trim();
    if (!text) {
      return null;
    }

    const left = line.location?.left ?? 0;
    const top = line.location?.top ?? 0;
    const width = line.location?.width ?? Math.max(text.length * 14, 24);
    const height = line.location?.height ?? 24;

    return {
      text,
      left,
      top,
      width,
      height,
      right: left + width,
      centerX: left + width / 2
    };
  }

  private normalizeLineText(text: string) {
    return text
      .replace(/[“”]/g, "\"")
      .replace(/[‘’]/g, "'")
      .replace(/[【】[\]<>]/g, "")
      .replace(/[|｜]/g, "")
      .replace(/\s{2,}/g, " ")
      .trim();
  }

  private shouldIgnorePositionedLine(
    line: PositionedLine,
    bounds: { minTop: number; maxBottom: number; maxRight: number; minLeft: number }
  ) {
    if (this.shouldIgnoreLine(line.text)) {
      return true;
    }

    const topNoiseThreshold = bounds.minTop + 48;
    const bottomNoiseThreshold = bounds.maxBottom - 72;
    const contentWidth = Math.max(bounds.maxRight - bounds.minLeft, 1);
    const isCentered = Math.abs(line.centerX - (bounds.minLeft + contentWidth / 2)) < contentWidth * 0.12;
    const isWide = line.width > contentWidth * 0.56;
    const isNarrow = line.width < contentWidth * 0.55;

    if (line.top <= topNoiseThreshold && isNarrow) {
      return true;
    }

    if (line.top + line.height >= bottomNoiseThreshold && isNarrow) {
      return true;
    }

    if (isCentered && isWide && !this.looksLikeChatLine(line.text)) {
      return true;
    }

    if (isCentered && this.looksLikeDecorativeText(line.text)) {
      return true;
    }

    return false;
  }

  private classifySpeaker(row: ChatRow, maxWidth: number, split: number, threshold: number): SpeakerLabel {
    const leftEdgeThreshold = maxWidth * 0.2;
    const rightEdgeThreshold = maxWidth * 0.8;

    if (row.right >= rightEdgeThreshold || row.centerX >= split + threshold) {
      return "用户";
    }

    if (row.left <= leftEdgeThreshold || row.centerX <= split - threshold) {
      return "对方";
    }

    return "待确认";
  }

  private shouldIgnoreLine(text: string) {
    const value = text.trim();
    if (!value) {
      return true;
    }

    if (/^\d{1,2}:\d{2}(:\d{2})?$/.test(value)) {
      return true;
    }

    if (/^(今天|昨天|星期[一二三四五六日天]|周[一二三四五六日天])$/.test(value)) {
      return true;
    }

    if (this.isUiNoise(value)) {
      return true;
    }

    if (this.looksLikeGarbage(value)) {
      return true;
    }

    return false;
  }

  private isUiNoise(value: string) {
    return [
      "微信",
      "返回",
      "更多",
      "发送",
      "消息",
      "输入",
      "键盘",
      "搜索",
      "通知",
      "拍摄",
      "相册",
      "收藏",
      "转账",
      "视频号",
      "表情",
      "按住说话"
    ].some((keyword) => value.includes(keyword));
  }

  private looksLikeGarbage(value: string) {
    if (!value) {
      return true;
    }

    const noSpace = value.replace(/\s+/g, "");
    const alphaNumeric = (noSpace.match(/[A-Za-z0-9]/g) ?? []).length;
    const cjk = (noSpace.match(/[\u4e00-\u9fa5]/g) ?? []).length;
    const punctuation = (noSpace.match(/[^\u4e00-\u9fa5A-Za-z0-9]/g) ?? []).length;

    if (cjk === 0 && alphaNumeric >= 6) {
      return true;
    }

    if (alphaNumeric >= 8 && punctuation >= 2 && cjk <= 1) {
      return true;
    }

    if (punctuation > cjk + alphaNumeric && noSpace.length >= 4) {
      return true;
    }

    return false;
  }

  private looksLikeDecorativeText(value: string) {
    const noSpace = value.replace(/\s+/g, "");
    if (noSpace.length < 4) {
      return false;
    }

    if (/[A-Z]{2,}/.test(noSpace) && !/[\u4e00-\u9fa5]/.test(noSpace)) {
      return true;
    }

    if (/^[\u4e00-\u9fa5]{2,8}$/.test(noSpace)) {
      return false;
    }

    return !/[，。！？,.!?]/.test(noSpace) && noSpace.length >= 10;
  }

  private looksLikeChatLine(value: string) {
    const text = value.trim();
    if (!text || text.length < 2) {
      return false;
    }

    if (this.shouldIgnoreLine(text)) {
      return false;
    }

    const cjkCount = (text.match(/[\u4e00-\u9fa5]/g) ?? []).length;
    const letterCount = (text.match(/[A-Za-z]/g) ?? []).length;
    return cjkCount + letterCount >= 2;
  }

  private redactSensitiveFragments(text: string) {
    return text
      .replace(/1[3-9]\d{9}/g, "[手机号已隐藏]")
      .replace(/\b\d{7,}\b/g, "[长数字已隐藏]")
      .replace(/\b[a-zA-Z][-_a-zA-Z0-9]{5,}\b/g, "[社交账号已隐藏]")
      .replace(/\b\d{1,2}:\d{2}(:\d{2})?\b/g, "[时间]")
      .trim();
  }
}
