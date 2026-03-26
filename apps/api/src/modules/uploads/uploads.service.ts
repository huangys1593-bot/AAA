import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { UploadsOcrService } from "./uploads-ocr.service";

@Injectable()
export class UploadsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ocrService: UploadsOcrService
  ) {}

  async createTextUpload(conversationId: string, rawText: string) {
    const conversation = await this.prisma.conversation.findFirst({
      where: { id: conversationId, deletedAt: null }
    });
    if (!conversation) {
      throw new NotFoundException("会话不存在");
    }

    const upload = await this.prisma.upload.create({
      data: {
        conversationId,
        userId: conversation.userId,
        uploadType: "text",
        rawText,
        parsedText: rawText.trim(),
        status: "parsed"
      }
    });

    return {
      upload: {
        id: upload.id,
        conversationId: upload.conversationId,
        uploadType: upload.uploadType,
        status: upload.status,
        parsedText: upload.parsedText,
        createdAt: upload.createdAt.toISOString()
      }
    };
  }

  async createImageUpload(
    conversationId: string,
    file: { fileName: string | null; mimeType?: string | null; buffer?: Buffer | null }
  ) {
    const conversation = await this.prisma.conversation.findFirst({
      where: { id: conversationId, deletedAt: null }
    });
    if (!conversation) {
      throw new NotFoundException("会话不存在");
    }

    const ocrResult = await this.ocrService.extractTextFromImage({
      fileName: file.fileName ?? undefined,
      buffer: file.buffer ?? Buffer.from("")
    });

    const upload = await this.prisma.upload.create({
      data: {
        conversationId,
        userId: conversation.userId,
        uploadType: "image",
        fileUrl: file.fileName ? `/uploads/${file.fileName}` : null,
        parsedText: ocrResult.parsedText,
        status: "parsed"
      }
    });

    return {
      upload: {
        id: upload.id,
        conversationId: upload.conversationId,
        uploadType: upload.uploadType,
        status: upload.status,
        fileUrl: upload.fileUrl,
        parsedText: upload.parsedText,
        ocr: {
          provider: ocrResult.provider,
          metadata: ocrResult.metadata ?? {}
        },
        createdAt: upload.createdAt.toISOString()
      }
    };
  }

  async deleteUpload(id: string) {
    const upload = await this.prisma.upload.findFirst({
      where: { id, deletedAt: null }
    });
    if (!upload) {
      throw new NotFoundException("上传记录不存在");
    }

    await this.prisma.upload.delete({ where: { id } });
    return { success: true, message: "上传记录已删除" };
  }
}
