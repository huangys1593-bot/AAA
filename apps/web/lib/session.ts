import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const SESSION_COOKIE = "bieji_token";

export async function getSessionToken() {
  const cookieStore = await cookies();
  return cookieStore.get(SESSION_COOKIE)?.value ?? null;
}

export async function requireSession(redirectTo = "/login") {
  const token = await getSessionToken();

  if (!token) {
    redirect(redirectTo);
  }

  return token;
}

export async function redirectIfAuthenticated(target = "/") {
  const token = await getSessionToken();

  if (token) {
    redirect(target);
  }
}
