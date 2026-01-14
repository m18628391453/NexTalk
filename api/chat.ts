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
  inputs: Record<string, any>; // 必填字段
  files?: any[];
  auto_generate_name?: boolean;
  workflow_id?: string;
  trace_id?: string; // 可选字段
}

class ChatService {
  private headers: HeadersInit;

  constructor() {
    this.headers = {
      'Authorization': `Bearer ${API_KEY}`,
      'Content-Type': 'application/json',
    };
  }

  // 阻塞模式
  async sendMessage(request: ChatRequest): Promise<ChatCompletionResponse> {
    const payload = {
      ...request,
      response_mode: request.response_mode || 'blocking',
    };

    console.log('发送请求:', payload);

    const response = await fetch(`${API_BASE_URL}/chat-messages`, {
      method: 'POST',
      headers: this.headers,
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const error = await response.json();
      console.error('API错误:', error);
      throw new Error(error.message || `发送消息失败: ${response.status}`);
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
    // 构建完整的请求体
    const payload: ChatRequest = {
      query: request.query,
      conversation_id: request.conversation_id,
      user: request.user || 'default_user',
      inputs: request.inputs || {}, // 确保有 inputs 字段
      response_mode: 'streaming',
    };

    console.log('发送流式请求:', payload);

    try {
      const response = await fetch(`${API_BASE_URL}/chat-messages`, {
        method: 'POST',
        headers: this.headers,
        body: JSON.stringify(payload),
      });

      console.log('响应状态:', response.status, response.statusText);

      if (!response.ok) {
        let errorMessage = `请求失败: ${response.status}`;
        try {
          const errorData = await response.json();
          errorMessage = `${errorMessage} - ${errorData.message || JSON.stringify(errorData)}`;
          console.error('API错误详情:', errorData);
        } catch (e) {
          // 如果无法解析JSON，尝试获取文本
          const errorText = await response.text();
          errorMessage = `${errorMessage} - ${errorText}`;
          console.error('API错误文本:', errorText);
        }
        throw new Error(errorMessage);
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
            console.log('流式响应完成');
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
                  console.log('收到数据块:', data.event, data);
                  onChunk(data);
                } catch (e) {
                  console.warn('解析流数据失败，跳过该行:', e, dataStr);
                  // 尝试打印原始数据
                  console.log('原始数据行:', line);
                }
              }
            } else if (line.trim()) {
              console.log('非data行:', line.trim());
            }
          }
        }
      } catch (streamError) {
        console.error('读取流时出错:', streamError);
        throw streamError;
      } finally {
        reader.releaseLock();
      }
    } catch (error) {
      console.error('流式请求失败:', error);
      onError(error);
    }
  }
}

export const chatService = new ChatService();