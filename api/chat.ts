// api/chat.ts
const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;
const API_KEY = process.env.NEXT_PUBLIC_API_KEY;

// 应用配置 - 根据你的实际应用信息填写
const APP_CONFIG = {
  appCode: 'zUROF5DahReBE7Iz',
  appPassport: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiIzMWE1OTYzYy0wMjhlLTRjYWMtOWFlMS1kYjkxYzQyYjQ0MWUiLCJzdWIiOiJXZWIgQVBJIFBhc3Nwb3J0IiwiYXBwX2lkIjoiMzFhNTk2M2MtMDI4ZS00Y2FjLTlhZTEtZGI5MWM0MmI0NDFlIiwiYXBwX2NvZGUiOiJ6VVJPRjVEYWhSZUJFN0l6IiwiZW5kX3VzZXJfaWQiOiJkMmU2MTBkYy1jNjA3LTRlZDgtOGUzNC1lNjYwNjIyZmEzMTUifQ.HbMDeK0nxL3_yGZrPlGWkWIxzgzLrPKlJQr7jdOuaWE',
  userId: 'e8390023-7bcf-4ad7-8947-99c87adb73e1', // 从passport解析出来的
  username: '赵梓宇', // 从referer中可以看到
};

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
  inputs: Record<string, any>;
  files?: any[];
  auto_generate_name?: boolean;
  workflow_id?: string;
  trace_id?: string;
}

class ChatService {
  private headers: HeadersInit;

  constructor() {
    this.headers = {
      'Authorization': `Bearer ${API_KEY}`,
      'Content-Type': 'application/json',
      'x-app-code': APP_CONFIG.appCode,
      'x-app-passport': APP_CONFIG.appPassport,
      'Referer': 'https://aiagent.ygwl.net/',
      'Origin': 'https://aiagent.ygwl.net',
    };
  }

  // 设置自定义用户信息
  setUserInfo(userId?: string, username?: string) {
    if (userId) {
      APP_CONFIG.userId = userId;
    }
    if (username) {
      APP_CONFIG.username = username;
    }
  }

  // 阻塞模式
  async sendMessage(request: ChatRequest): Promise<ChatCompletionResponse> {
    const payload = {
      ...request,
      response_mode: request.response_mode || 'blocking',
      user: request.user || APP_CONFIG.userId, // 使用配置的用户ID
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
      user: request.user || APP_CONFIG.userId, // 使用配置的用户ID
      inputs: request.inputs || {},
      response_mode: 'streaming',
      trace_id: request.trace_id || `trace_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    };

    console.log('发送流式请求:', payload);
    console.log('请求头:', this.headers);

    try {
      const response = await fetch(`${API_BASE_URL}/chat-messages`, {
        method: 'POST',
        headers: this.headers,
        body: JSON.stringify(payload),
      });

      console.log('响应状态:', response.status, response.statusText);
      console.log('响应头:', Object.fromEntries(response.headers.entries()));

      if (!response.ok) {
        let errorMessage = `请求失败: ${response.status}`;
        try {
          const errorData = await response.json();
          errorMessage = `${errorMessage} - ${errorData.code || ''}: ${errorData.message || JSON.stringify(errorData)}`;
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
      const decoder = new TextDecoder('utf-8');
      let buffer = '';

      try {
        while (true) {
          const { done, value } = await reader.read();
          
          if (done) {
            console.log('流式响应完成');
            onComplete();
            break;
          }

          // 解码数据
          const chunkText = decoder.decode(value, { stream: true });
          buffer += chunkText;
          
          // 按SSE格式分割（data: 开头，\n\n结尾）
          const events = buffer.split('\n\n');
          
          // 保留最后一个不完整的事件
          buffer = events.pop() || '';

          for (const event of events) {
            if (!event.trim()) continue;
            
            const lines = event.split('\n');
            let dataLine = '';
            
            for (const line of lines) {
              if (line.startsWith('data: ')) {
                dataLine = line.slice(6).trim();
                break;
              }
            }
            
            if (dataLine) {
              try {
                const data = JSON.parse(dataLine);
                console.log(`收到事件 [${data.event}]:`, data);
                onChunk(data);
                
                // 如果是结束事件，也触发完成回调
                if (data.event === 'message_end' || data.event === 'workflow_finished') {
                  console.log('收到结束事件，标记完成');
                }
              } catch (e) {
                console.warn('解析JSON失败:', e, '原始数据:', dataLine);
                // 尝试打印更多信息
                if (dataLine.includes('event')) {
                  console.log('数据包含event字段，尝试手动解析部分内容');
                  const match = dataLine.match(/"event"\s*:\s*"([^"]+)"/);
                  if (match) {
                    console.log('检测到事件类型:', match[1]);
                  }
                }
              }
            } else {
              console.log('非标准SSE格式:', event.trim());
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