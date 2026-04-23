import api from "./client";

interface ChatMessage {
  role: string;
  content: string;
  [key: string]: unknown;
}

interface ChatResponse {
  resposta: string;
  historico: ChatMessage[];
}

export const assistenteApi = {
  chat: (mensagem: string, historico: ChatMessage[] = []) =>
    api
      .post<ChatResponse>("/assistente/chat", { mensagem, historico })
      .then((r) => r.data),
};
