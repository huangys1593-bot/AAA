import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

type ReportJsonPayload = {
  judgment?: string;
  keyReminder?: string;
  key_reminder?: string;
  nextStep?: string;
  next_step?: string;
  why?: string[];
  positiveSignals?: string[];
  positive_signals?: string[];
  riskSignals?: string[];
  risk_signals?: string[];
  suggestedActions?: string[];
  suggested_actions?: string[];
  notSuggestedActions?: string[];
  not_suggested_actions?: string[];
};

type SummaryJsonPayload = {
  judgment?: string;
  keyReminder?: string;
  key_reminder?: string;
  nextStep?: string;
  next_step?: string;
};

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async getReport(id: string) {
    const report = await this.prisma.report.findFirst({
      where: { id, deletedAt: null }
    });

    if (!report) {
      return null;
    }

    const reportJson = (report.reportJson ?? {}) as ReportJsonPayload;
    const summaryJson = (report.summaryJson ?? {}) as SummaryJsonPayload;
    const analysisTask = await this.prisma.analysisTask.findUnique({ where: { id: report.analysisTaskId } });
    const defaults = this.buildFallbackReport(summaryJson);

    return {
      id: report.id,
      analysisTaskId: report.analysisTaskId,
      conversationId: analysisTask?.conversationId ?? "",
      judgment: this.readText(reportJson.judgment, defaults.judgment),
      keyReminder: this.readText(reportJson.keyReminder ?? reportJson.key_reminder, defaults.keyReminder),
      nextStep: this.readText(reportJson.nextStep ?? reportJson.next_step, defaults.nextStep),
      why: this.readArray(reportJson.why, defaults.why),
      positiveSignals: this.readArray(reportJson.positiveSignals ?? reportJson.positive_signals, defaults.positiveSignals),
      riskSignals: this.readArray(reportJson.riskSignals ?? reportJson.risk_signals, defaults.riskSignals),
      suggestedActions: this.readArray(
        reportJson.suggestedActions ?? reportJson.suggested_actions,
        defaults.suggestedActions
      ),
      notSuggestedActions: this.readArray(
        reportJson.notSuggestedActions ?? reportJson.not_suggested_actions,
        defaults.notSuggestedActions
      ),
      createdAt: report.createdAt.toISOString()
    };
  }

  async deleteReport(id: string) {
    const report = await this.prisma.report.findFirst({ where: { id, deletedAt: null } });
    if (!report) {
      throw new NotFoundException("报告不存在");
    }

    await this.prisma.report.delete({ where: { id } });
    return { success: true, message: "报告已删除" };
  }

  private buildFallbackReport(summary: SummaryJsonPayload) {
    const judgment = this.readText(summary.judgment, "现在更像是低回应观察期");
    const keyReminder = this.readText(summary.keyReminder ?? summary.key_reminder, "现在不适合继续推进");
    const nextStep = this.readText(
      summary.nextStep ?? summary.next_step,
      "先停一下，观察互动节奏，给对方留一点心理处理空间。"
    );

    return {
      judgment,
      keyReminder,
      nextStep,
      why: [
        "目前可用的分析依据有限，但整体互动节奏更偏向降温观察。",
        "在没有更多稳定正向信号之前，继续推进通常会增加对方压力。"
      ],
      positiveSignals: ["你们之间还保留了观察和调整空间。"],
      riskSignals: ["如果现在继续追问或推进，容易让关系更紧绷。"],
      suggestedActions: ["先放慢节奏，优先看清互动变化。"],
      notSuggestedActions: ["不要急着把情绪和要求一次性压给对方。"]
    };
  }

  private readText(value: unknown, fallback: string) {
    return typeof value === "string" && value.trim().length > 0 ? value.trim() : fallback;
  }

  private readArray(value: unknown, fallback: string[]) {
    if (!Array.isArray(value)) {
      return fallback;
    }

    const items = value
      .map((item) => (typeof item === "string" ? item.trim() : ""))
      .filter(Boolean);

    return items.length ? items : fallback;
  }
}
