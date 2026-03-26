import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class PrivacyService {
  constructor(private readonly prisma: PrismaService) {}

  getContent() {
    return {
      privacy: [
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
      ],
      boundaries: [
        "我们只使用你主动提供的内容完成当前分析，不鼓励任何骚扰、操控或报复性行为。",
        "你随时可以清空所有聊天记录，清除后的内容将无法恢复。"
      ]
    };
  }

  async getRecords() {
    const [conversations, uploads, reports] = await Promise.all([
      this.prisma.conversation.findMany({
        where: { deletedAt: null },
        orderBy: { updatedAt: "desc" },
        include: {
          messages: {
            where: { deletedAt: null },
            orderBy: { createdAt: "desc" },
            take: 1
          }
        }
      }),
      this.prisma.upload.findMany({
        where: { deletedAt: null },
        orderBy: { createdAt: "desc" }
      }),
      this.prisma.report.findMany({
        where: { deletedAt: null },
        orderBy: { createdAt: "desc" }
      })
    ]);

    return {
      conversations: conversations.map((conversation) => {
        const latestMessage = conversation.messages[0];
        const content = latestMessage?.contentJson as { text?: string } | undefined;
        const preview = content?.text?.trim();

        return {
          id: conversation.id,
          updatedAt: conversation.updatedAt.toISOString(),
          label: preview ? this.limitText(preview, 24) : `最近会话 ${conversation.id.slice(0, 6)}`
        };
      }),
      uploads: uploads.map((upload: { id: string; uploadType: string; createdAt: Date }) => ({
        id: upload.id,
        type: upload.uploadType,
        createdAt: upload.createdAt.toISOString(),
        label: upload.uploadType === "text" ? "聊天文字上传" : "聊天截图上传"
      })),
      reports: reports.map((report: { id: string; createdAt: Date; reportJson: unknown }) => {
        const reportJson = report.reportJson as { judgment?: string };
        return {
          id: report.id,
          createdAt: report.createdAt.toISOString(),
          label: reportJson.judgment ?? "关系分析报告"
        };
      })
    };
  }

  async clearAllConversations() {
    const user = await this.ensureSeedUser();

    await this.prisma.conversation.deleteMany({
      where: { userId: user.id }
    });

    return {
      success: true,
      message: "聊天记录已清空"
    };
  }

  private async ensureSeedUser() {
    const existingUser = await this.prisma.user.findFirst({ orderBy: { createdAt: "asc" } });
    if (existingUser) {
      return existingUser;
    }

    return this.prisma.user.create({
      data: { phone: "13800138000" }
    });
  }

  private limitText(value: string, maxLength: number) {
    if (value.length <= maxLength) {
      return value;
    }

    return `${value.slice(0, maxLength)}...`;
  }
}
