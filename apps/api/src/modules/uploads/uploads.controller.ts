import { Body, Controller, Delete, Param, Post, UploadedFile, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { UploadsService } from "./uploads.service";

@Controller("uploads")
export class UploadsController {
  constructor(private readonly uploadsService: UploadsService) {}

  @Post("text")
  createTextUpload(
    @Body() body: { conversation_id: string; raw_text: string }
  ) {
    return this.uploadsService.createTextUpload(body.conversation_id, body.raw_text);
  }

  @Post("image")
  @UseInterceptors(FileInterceptor("file"))
  createImageUpload(
    @Body() body: { conversation_id: string; file_name?: string },
    @UploadedFile() file?: { originalname?: string; mimetype?: string; buffer?: Buffer }
  ) {
    return this.uploadsService.createImageUpload(body.conversation_id, {
      fileName: file?.originalname ?? body.file_name ?? null,
      mimeType: file?.mimetype ?? null,
      buffer: file?.buffer ?? null
    });
  }

  @Delete(":id")
  deleteUpload(@Param("id") id: string) {
    return this.uploadsService.deleteUpload(id);
  }
}