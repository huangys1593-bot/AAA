import { Controller, Delete, Get } from "@nestjs/common";
import { PrivacyService } from "./privacy.service";

@Controller("privacy")
export class PrivacyController {
  constructor(private readonly privacyService: PrivacyService) {}

  @Get("content")
  getContent() {
    return this.privacyService.getContent();
  }

  @Get("records")
  getRecords() {
    return this.privacyService.getRecords();
  }

  @Delete("conversations")
  clearAllConversations() {
    return this.privacyService.clearAllConversations();
  }
}
