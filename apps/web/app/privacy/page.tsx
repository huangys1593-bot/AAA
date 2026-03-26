import { requireSession } from "../../lib/session";
import PrivacyClient from "./privacy-client";

export default async function PrivacyPage() {
  await requireSession();

  return <PrivacyClient />;
}
