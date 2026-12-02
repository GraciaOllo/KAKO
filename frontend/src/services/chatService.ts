import { apiFetch } from "./api/client";

export async function sendChatMessage(message: string): Promise<string> {
  const result = await apiFetch<{ answer: string }>("/chat", {
    method: "POST",
    body: { message },
  });
  return result.answer;
}
