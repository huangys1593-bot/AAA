import NewChatClient from "./new-chat-client";
import { requireSession } from "../../../lib/session";

export default async function NewChatPage({
  searchParams
}: {
  searchParams: Promise<{ prompt?: string; scenario?: string }>;
}) {
  await requireSession();
  const params = await searchParams;

  return <NewChatClient prompt={params.prompt ?? null} scenario={params.scenario ?? null} />;
}
