// api/chat.ts
const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:5001/v1';
const API_KEY = process.env.NEXT_PUBLIC_API_KEY || 'app-H4Y4Lt3oNvvuNG5eTJie439Z';

export interface ChatMessage {
  id?: string;
  content: string;
  sender: 'user' | 'ai';
  message_id?: string;
  conversation_id?: string;
  created_at?: number;
}

export interface ChatCompletionResponse {
  event: string;
  task_id: string;
  id: string;
  message_id: string;
  conversation_id: string;
  mode: string;
  answer: string;
  metadata: any;
  usage?: any;
  retriever_resources?: any[];
  created_at: number;
}

export interface ChatRequest {
  query: string;
  response_mode?: 'streaming' | 'blocking';
  conversation_id?: string;
  user?: string;
  inputs?: Record<string, any>;
  files?: any[];
  auto_generate_name?: boolean;
  workflow_id?: string;
}

class ChatService {
  private headers: HeadersInit;

  constructor() {
    this.headers = {
      'Authorization': `Bearer ${API_KEY}`,
      'Content-Type': 'application/json',
    };
  }

  async sendMessage(request: ChatRequest): Promise<ChatCompletionResponse> {
    // 默认使用流式响应
    const payload = {
      ...request,
      response_mode: request.response_mode || 'blocking',
    };

    const response = await fetch(`${API_BASE_URL}/chat-messages`, {
      method: 'POST',
      headers: this.headers,
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || '发送消息失败');
    }

    return response.json();
  }

  // 流式响应处理
  async sendMessageStream(
    request: ChatRequest,
    onChunk: (chunk: any) => void,
    onComplete: () => void,
    onError: (error: any) => void
  ) {
    const payload = {
      ...request,
      response_mode: 'streaming',
    };

    try {
      const response = await fetch(`${API_BASE_URL}/chat-messages`, {
        method: 'POST',
        headers: this.headers,
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`请求失败: ${response.status} - ${errorText}`);
      }

      if (!response.body) {
        throw new Error('响应体为空');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      try {
        while (true) {
          const { done, value } = await reader.read();
          
          if (done) {
            onComplete();
            break;
          }

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n\n');
          
          // 保留最后一行（可能是不完整的）
          buffer = lines.pop() || '';

          for (const line of lines) {
            if (line.trim().startsWith('data: ')) {
              const dataStr = line.trim().slice(6);
              if (dataStr.trim()) {
                try {
                  const data = JSON.parse(dataStr);
                  onChunk(data);
                } catch (e) {
                  console.warn('解析流数据失败，跳过该行:', e, dataStr);
                }
              }
            }
          }
        }
      } finally {
        reader.releaseLock();
      }
    } catch (error) {
      onError(error);
    }
  }
}

export const chatService = new ChatService();