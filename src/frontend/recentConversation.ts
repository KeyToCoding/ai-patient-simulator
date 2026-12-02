import type { ChatMessage } from "../backend/chatService";

// Keep whole recent exchanges. The report retains the full local transcript.
export function recentConversation(messages: ChatMessage[]) {
  const recent: ChatMessage[] = [];
  let bytes = 0;
  for (const { sender, text } of messages.slice(-39).reverse()) {
    const size = new TextEncoder().encode(JSON.stringify({ sender, text })).length;
    if (bytes + size > 30_000 && recent.length) break;
    recent.unshift({ sender, text });
    bytes += size;
  }
  if (recent[0]?.sender === "patient") recent.shift();
  return recent;
}
