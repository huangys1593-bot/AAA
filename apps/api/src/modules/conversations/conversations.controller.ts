import { Body, Controller, Delete, Get, Headers, Param, Post } from "@nestjs/common";
import { ConversationsService } from "./conversations.service";

@Controller("conversations")
export class ConversationsController {
  constructor(private readonly conversationsService: ConversationsService) {}

  @Get("recent/latest")
  getLatestConversation() {
    return this.conversationsService.getLatestConversation();
  }

  @Get()
  listConversations() {
    return this.conversationsService.listConversations();
  }

  @Post()
  createConversation(@Body() body: { entry_source?: string }) {
    return this.conversationsService.createConversation(body.entry_source);
  }

  @Get(":id")
  getConversation(@Param("id") id: string) {
    return this.conversationsService.getConversation(id);
  }

  @Get(":id/messages")
  getMessages(@Param("id") id: string) {
    return this.conversationsService.getMessages(id);
  }

  @Post(":id/messages")
  sendMessage(
    @Param("id") id: string,
    @Headers("x-bieji-scenario") scenario: string | undefined,
    @Body()
    body: {
      message_type?: "text" | "quick_prompt";
      content?: { text?: string };
    }
  ) {
    return this.conversationsService.sendMessage(
      id,
      body.message_type ?? "text",
      body.content?.text ?? "",
      scenario
    );
  }

  @Delete(":id")
  deleteConversation(@Param("id") id: string) {
    return this.conversationsService.deleteConversation(id);
  }
}
