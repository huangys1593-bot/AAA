import LoginClient from "./login-client";
import { redirectIfAuthenticated } from "../../lib/session";

export default async function LoginPage() {
  await redirectIfAuthenticated("/");

  return <LoginClient />;
}
