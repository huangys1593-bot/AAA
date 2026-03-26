import { Injectable, NotFoundException } from "@nestjs/common";
import { AiOrchestratorService } from "../ai-orchestrator/ai-orchestrator.service";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class ConversationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly aiOrchestrator: AiOrchestratorService
  ) {}

  async getLatestConversation() {
    const user = await this.ensureSeedUser();

    const conversation = await this.prisma.conversation.findFirst({
      where: { userId: user.id, deletedAt: null },
      orderBy: { updatedAt: "desc" }
    });

    return {
      conversation: conversation ? this.serializeConversation(conversation) : null
    };
  }

  async listConversations() {
    const user = await this.ensureSeedUser();

    const conversations = await this.prisma.conversation.findMany({
      where: { userId: user.id, deletedAt: null },
      orderBy: { updatedAt: "desc" },
      include: {
        messages: {
          where: { deletedAt: null },
          orderBy: { createdAt: "desc" },
          take: 1
        }
      }
    });

    return {
      conversations: conversations.map((conversation) => {
        const latestMessage = conversation.messages[0];
        const content = latestMessage?.contentJson as { text?: string } | undefined;
        const preview = content?.text?.slice(0, 60) ?? "继续和我说说";

        return {
          id: conversation.id,
          entry_source: conversation.entrySource,
          title: conversation.title,
          preview,
          updated_at: conversation.updatedAt.toISOString(),
          created_at: conversation.createdAt.toISOString()
        };
      })
    };
  }

  async createConversation(entrySource = "home_input") {
    const user = await this.ensureSeedUser();

    const conversation = await this.prisma.conversation.create({
      data: {
        userId: user.id,
        entrySource,
        title: null
      }
    });

    return {
      conversation: this.serializeConversation(conversation)
    };
  }

  async getConversation(id: string) {
    const conversation = await this.prisma.conversation.findFirst({
      where: { id, deletedAt: null }
    });

    if (!conversation) {
      throw new NotFoundException("会话不存在");
    }

    return { conversation: this.serializeConversation(conversation) };
  }

  async getMessages(id: string) {
    await this.ensureConversation(id);

    const messages = await this.prisma.message.findMany({
      where: { conversationId: id, deletedAt: null },
      orderBy: { createdAt: "asc" }
    });

    return {
      messages: messages.map((message) => ({
        id: message.id,
        role: message.role as "user" | "assistant" | "system",
        message_type: message.messageType,
        content: message.contentJson as Record<string, unknown>,
        created_at: message.createdAt.toISOString()
      }))
    };
  }

  async appendSummaryCard(
    conversationId: string,
    summary: { reportId: string; judgment: string; keyReminder: string; nextStep: string }
  ) {
    await this.ensureConversation(conversationId);

    const summaryMessage = await this.prisma.message.create({
      data: {
        conversationId,
        role: "assistant",
        messageType: "summary_card",
        contentJson: {
          report_id: summary.reportId,
          judgment: summary.judgment,
          key_reminder: summary.keyReminder,
          next_step: summary.nextStep
        }
      }
    });

    await this.prisma.conversation.update({
      where: { id: conversationId },
      data: { updatedAt: summaryMessage.createdAt }
    });

    return summaryMessage;
  }

  async sendMessage(id: string, messageType: "text" | "quick_prompt", text: string, scenario?: string) {
    await this.ensureConversation(id);

    const recentUserMessages = await this.prisma.message.findMany({
      where: { conversationId: id, role: "user", deletedAt: null },
      orderBy: { createdAt: "desc" },
      take: 5
    });

    const plan = await this.aiOrchestrator.planReply({
      text,
      scenario,
      context: {
        recentUserTexts: recentUserMessages
          .map((message) => {
            const content = message.contentJson as { text?: string };
            return content.text ?? "";
          })
          .filter(Boolean)
      }
    });

    const [userMessage, assistantMessage] = await this.prisma.$transaction([
      this.prisma.message.create({
        data: {
          conversationId: id,
          role: "user",
          messageType,
          contentJson: { text }
        }
      }),
      this.prisma.message.create({
        data: {
          conversationId: id,
          role: "assistant",
          messageType: "text",
          contentJson: { text: plan.text }
        }
      })
    ]);

    await this.prisma.conversation.update({
      where: { id },
      data: { updatedAt: assistantMessage.createdAt }
    });

    return {
      user_message: {
        id: userMessage.id,
        role: userMessage.role,
        message_type: userMessage.messageType,
        content: userMessage.contentJson,
        created_at: userMessage.createdAt.toISOString()
      },
      assistant_message: {
        id: assistantMessage.id,
        role: assistantMessage.role,
        message_type: assistantMessage.messageType,
        content: assistantMessage.contentJson,
        created_at: assistantMessage.createdAt.toISOString()
      },
      actions: plan.actions
    };
  }

  async deleteConversation(id: string) {
    await this.ensureConversation(id);

    await this.prisma.conversation.delete({ where: { id } });

    return { success: true, message: "会话已删除" };
  }

  private async ensureConversation(id: string) {
    const conversation = await this.prisma.conversation.findFirst({
      where: { id, deletedAt: null }
    });

    if (!conversation) {
      throw new NotFoundException("会话不存在");
    }

    return conversation;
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

  private serializeConversation(conversation: {
    id: string;
    entrySource: string;
    title: string | null;
    summary: unknown;
    createdAt: Date;
    updatedAt: Date;
  }) {
    return {
      id: conversation.id,
      entry_source: conversation.entrySource,
      title: conversation.title,
      summary: conversation.summary,
      created_at: conversation.createdAt.toISOString(),
      updated_at: conversation.updatedAt.toISOString()
    };
  }
}
