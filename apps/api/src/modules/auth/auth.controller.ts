import { Body, Controller, Get, Post } from "@nestjs/common";
import { AuthService } from "./auth.service";

@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post("send-code")
  sendCode(@Body() body: { phone: string }) {
    return this.authService.sendCode(body.phone);
  }

  @Post("login")
  login(@Body() body: { phone: string; code: string }) {
    return this.authService.login(body.phone, body.code);
  }

  @Get("me")
  me() {
    return this.authService.me();
  }
}