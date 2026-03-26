import { requireSession } from "../../lib/session";
import ConversationsClient from "./conversations-client";

export default async function ConversationsPage() {
  await requireSession();

  return <ConversationsClient />;
}
