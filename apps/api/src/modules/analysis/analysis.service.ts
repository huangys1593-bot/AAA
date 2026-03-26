import { Injectable, NotFoundException } from "@nestjs/common";
import { AiOrchestratorService } from "../ai-orchestrator/ai-orchestrator.service";
import { PrismaService } from "../prisma/prisma.service";
import { ConversationsService } from "../conversations/conversations.service";

@Injectable()
export class AnalysisService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly conversationsService: ConversationsService,
    private readonly aiOrchestrator: AiOrchestratorService
  ) {}

  async createAnalysis(
    conversationId: string,
    uploadId: string | null,
    triggerSource: "user_upload" | "ai_suggest" | "direct_request",
    scenario?: string
  ) {
    const conversation = await this.prisma.conversation.findFirst({
      where: { id: conversationId, deletedAt: null }
    });
    if (!conversation) {
      throw new NotFoundException("会话不存在");
    }

    const task = await this.prisma.analysisTask.create({
      data: {
        conversationId,
        uploadId,
        triggerSource,
        status: "pending"
      }
    });

    void this.processTask(task.id, scenario);

    return {
      analysis_task: {
        id: task.id,
        conversationId: task.conversationId,
        uploadId: task.uploadId,
        status: task.status,
        triggerSource: task.triggerSource,
        createdAt: task.createdAt.toISOString(),
        completedAt: task.completedAt
      }
    };
  }

  async getStatus(id: string) {
    const task = await this.prisma.analysisTask.findUnique({ where: { id } });
    if (!task) {
      throw new NotFoundException("分析任务不存在");
    }

    return {
      analysis_task: {
        id: task.id,
        status: task.status,
        createdAt: task.createdAt.toISOString(),
        completedAt: task.completedAt?.toISOString() ?? null,
        errorMessage: task.errorMessage
      }
    };
  }

  async getSummary(id: string) {
    const task = await this.prisma.analysisTask.findUnique({ where: { id } });
    if (!task) {
      throw new NotFoundException("分析任务不存在");
    }

    if (task.status !== "completed") {
      return {
        analysis_task: {
          id: task.id,
          status: task.status,
          createdAt: task.createdAt.toISOString(),
          completedAt: task.completedAt?.toISOString() ?? null,
          errorMessage: task.errorMessage
        },
        summary_card: null
      };
    }

    const report = await this.prisma.report.findFirst({ where: { analysisTaskId: id } });
    if (!report) {
      throw new NotFoundException("分析结果不存在");
    }

    const summary = report.summaryJson as { judgment: string; keyReminder: string; nextStep: string };

    return {
      analysis_task: {
        id: task.id,
        status: task.status,
        createdAt: task.createdAt.toISOString(),
        completedAt: task.completedAt?.toISOString() ?? null,
        errorMessage: task.errorMessage
      },
      summary_card: {
        report_id: report.id,
        judgment: summary.judgment,
        key_reminder: summary.keyReminder,
        next_step: summary.nextStep
      },
      followup_actions: [
        { type: "quick_followup", label: "为什么会这样判断？" },
        { type: "quick_followup", label: "我现在还要不要联系他？" }
      ]
    };
  }

  private async processTask(taskId: string, scenario?: string) {
    await this.prisma.analysisTask.update({
      where: { id: taskId },
      data: { status: "processing" }
    });

    setTimeout(async () => {
      const currentTask = await this.prisma.analysisTask.findUnique({ where: { id: taskId } });
      if (!currentTask) return;

      const upload = currentTask.uploadId
        ? await this.prisma.upload.findUnique({ where: { id: currentTask.uploadId } })
        : null;

      const analysisResult = await this.aiOrchestrator.buildAnalysis({
        scenario,
        parsedText: upload?.parsedText ?? upload?.rawText ?? null
      });

      const report = await this.prisma.report.create({
        data: {
          analysisTaskId: currentTask.id,
          summaryJson: analysisResult.summary,
          reportJson: analysisResult.report
        }
      });

      await this.conversationsService.appendSummaryCard(currentTask.conversationId, {
        reportId: report.id,
        judgment: analysisResult.summary.judgment,
        keyReminder: analysisResult.summary.keyReminder,
        nextStep: analysisResult.summary.nextStep
      });

      await this.prisma.analysisTask.update({
        where: { id: currentTask.id },
        data: {
          status: "completed",
          completedAt: new Date()
        }
      });
    }, 1200);
  }
}
