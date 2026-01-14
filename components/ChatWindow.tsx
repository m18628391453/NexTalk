"use client";

import React, { useState, useRef, useEffect } from 'react';
import {
  SquarePen,
  PanelLeft,
} from 'lucide-react';
import MessageInput from './MessageInput';
import QuickActions from './QuickActions';
import { chatService } from '../api/chat';

interface ChatMessage {
  id: number;
  content: string;
  sender: 'user' | 'ai';
  message_id?: string;
  conversation_id?: string;
  created_at?: number;
}

export default function ChatWindow() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [currentConversationId, setCurrentConversationId] = useState<string>();
  const [currentTaskId, setCurrentTaskId] = useState<string>();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController>(null);

  // 自动滚动到底部
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // ChatWindow.tsx 修改 handleSendMessage 函数中的调用部分
  const handleSendMessage = async (message: string) => {
    console.log('发送消息:', message);
    
    // 添加用户消息
    const userMessage: ChatMessage = {
      id: Date.now(),
      content: message,
      sender: 'user',
    };
    setMessages(prev => [...prev, userMessage]);
    
    // 准备AI消息占位
    const aiMessageId = Date.now() + 1;
    const aiMessage: ChatMessage = {
      id: aiMessageId,
      content: '',
      sender: 'ai',
    };
    setMessages(prev => [...prev, aiMessage]);
    
    setIsLoading(true);
    
    // 如果有之前的对话，取消它
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    
    // 创建新的AbortController
    abortControllerRef.current = new AbortController();
    
    try {
      let accumulatedContent = '';
      let messageId: string | undefined;
      let conversationId: string | undefined;
      
      await chatService.sendMessageStream(
        {
          query: message,
          conversation_id: currentConversationId,
          user: 'demo_user_123', // 使用一个固定的用户ID
          inputs: {}, // 添加必填的inputs字段（可以为空对象）
          response_mode: 'streaming',
        },
        (chunk) => {
          console.log('处理数据块:', chunk.event);
          
          switch (chunk.event) {
            case 'message':
              // 累积文本内容
              accumulatedContent += chunk.answer || '';
              messageId = chunk.message_id;
              conversationId = chunk.conversation_id;
              
              setMessages(prev => 
                prev.map(msg => 
                  msg.id === aiMessageId 
                    ? { 
                        ...msg, 
                        content: accumulatedContent,
                        message_id: messageId,
                        conversation_id: conversationId,
                        created_at: chunk.created_at
                      } 
                    : msg
                )
              );
              
              // 更新会话ID
              if (conversationId && !currentConversationId) {
                setCurrentConversationId(conversationId);
                console.log('设置新会话ID:', conversationId);
              }
              
              if (chunk.task_id) {
                setCurrentTaskId(chunk.task_id);
              }
              break;
              
            case 'message_end':
              console.log('收到消息结束事件:', chunk);
              setIsLoading(false);
              break;
              
            case 'error':
              console.error('流式错误:', chunk);
              setIsLoading(false);
              setMessages(prev => 
                prev.map(msg => 
                  msg.id === aiMessageId 
                    ? { 
                        ...msg, 
                        content: `抱歉，发生错误: ${chunk.message || '未知错误'}` 
                      } 
                    : msg
                )
              );
              break;
              
            case 'workflow_started':
              console.log('工作流开始:', chunk);
              break;
              
            case 'node_started':
              console.log('节点开始:', chunk);
              break;
              
            case 'node_finished':
              console.log('节点完成:', chunk);
              break;
              
            case 'workflow_finished':
              console.log('工作流完成:', chunk);
              break;
              
            case 'ping':
              console.log('收到ping事件');
              break;
              
            default:
              console.log('其他事件:', chunk.event, chunk);
          }
        },
        () => {
          console.log('流式响应完成回调');
          setIsLoading(false);
        },
        (error) => {
          console.error('流式请求失败:', error);
          setIsLoading(false);
          
          // 如果错误，更新AI消息为错误提示
          setMessages(prev => 
            prev.map(msg => 
              msg.id === aiMessageId 
                ? { 
                    ...msg, 
                    content: error instanceof Error 
                      ? `抱歉，请求失败: ${error.message}` 
                      : '抱歉，网络请求失败，请重试。' 
                  } 
                : msg
            )
          );
        }
      );
    } catch (error) {
      console.error('发送消息失败:', error);
      setIsLoading(false);
      
      setMessages(prev => 
        prev.map(msg => 
          msg.id === aiMessageId 
            ? { 
                ...msg, 
                content: error instanceof Error 
                  ? `抱歉，请求失败: ${error.message}` 
                  : '抱歉，请求失败，请重试。' 
              } 
            : msg
        )
      );
    }
  };

  const handleQuickAction = (actionId: string) => {
    console.log('快捷功能:', actionId);
    
    const actionPrompts: Record<string, string> = {
      'image_generation': '请为我生成一张风景图片',
      'writing_assistant': '请帮我写一篇关于人工智能的文章',
      'translation': '请将"你好，世界"翻译成英文',
      'coding': '请帮我写一个React组件的示例代码',
      'deep_research': '请深入研究人工智能的伦理问题',
      'ai_podcast': '我想了解关于机器学习的播客内容',
    };
    
    const prompt = actionPrompts[actionId] || `我想使用${actionId}功能，请帮我...`;
    handleSendMessage(prompt);
  };

  const handleAttachmentClick = () => {
    console.log('点击了附件按钮');
    // 这里可以实现文件上传逻辑
  };

  const handleVoiceInputClick = () => {
    console.log('点击了语音输入按钮');
    // 这里可以实现语音输入逻辑
  };

  const handleNewConversation = () => {
    setMessages([]);
    setCurrentConversationId(undefined);
    setCurrentTaskId(undefined);
    
    // 取消当前请求
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    
    setIsLoading(false);
    console.log('开始了新的对话');
  };

  // 添加样式动画
  const styles = `
    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(10px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .animate-fadeIn {
      animation: fadeIn 0.3s ease-out;
    }
    
    @keyframes spin-slow {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }
    .animate-spin-slow {
      animation: spin-slow 3s linear infinite;
    }
  `;

  return (
    <div className="flex flex-col w-full h-screen bg-[#f9fafb] text-[#1a1a1a]">
      <style>{styles}</style>
      
      {/* 顶部导航栏 */}
      <header className="flex items-center justify-between p-4 border-b border-gray-100 bg-white/80 backdrop-blur-sm sticky top-0 z-10">
        <button 
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          title="展开侧边栏"
          onClick={() => console.log('展开侧边栏')}
        >
          <PanelLeft className="w-5 h-5 text-gray-600" />
        </button>
        
        <div className="flex flex-col items-center">
          <h1 className="text-xl font-semibold text-gray-800">
            AI 助手
          </h1>
          {currentConversationId && (
            <p className="text-xs text-gray-500 mt-1">
              会话ID: {currentConversationId.slice(0, 8)}...
            </p>
          )}
        </div>
        
        <button 
          className={`flex items-center gap-1 px-4 py-2 text-sm border rounded-full transition-colors ${
            isLoading 
              ? 'text-gray-400 border-gray-200 cursor-not-allowed' 
              : 'text-blue-600 border-blue-200 hover:bg-blue-50 hover:border-blue-300'
          }`}
          onClick={handleNewConversation}
          disabled={isLoading}
          title={isLoading ? "等待回复完成后可开始新对话" : "开始新对话"}
        >
          <SquarePen className="w-4 h-4" />
          <span>新对话</span>
        </button>
      </header>

      {/* 消息历史区域 */}
      <div className="flex-1 overflow-y-auto p-4">
        {messages.length === 0 ? (
          // 初始状态：显示欢迎信息和快捷功能
          <div className="flex flex-col items-center justify-center h-full -mt-12">
            <div className="text-center mb-12">
              <h1 className="text-4xl font-semibold mb-4 tracking-tight bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                你好，我是 AI 助手
              </h1>
              <p className="text-gray-600 text-lg max-w-md">
                基于工作流编排的智能助手，可以帮你处理各种任务
              </p>
            </div>
            
            {/* 快捷功能卡片 - 放在中间 */}
            <div className="w-full max-w-4xl">
              <QuickActions onActionClick={handleQuickAction} />
            </div>
          </div>
        ) : (
          // 有消息时的显示
          <div className="max-w-3xl mx-auto space-y-6 pb-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'} animate-fadeIn`}
              >
                <div
                  className={`max-w-[80%] rounded-2xl px-5 py-3 ${
                    msg.sender === 'user'
                      ? 'bg-blue-600 text-white rounded-br-none'
                      : 'bg-white border border-gray-200 shadow-sm rounded-bl-none'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                  {msg.created_at && (
                    <p className={`text-xs mt-1 ${msg.sender === 'user' ? 'text-blue-200' : 'text-gray-500'}`}>
                      {new Date(msg.created_at * 1000).toLocaleTimeString()}
                    </p>
                  )}
                </div>
              </div>
            ))}
            
            {isLoading && (
              <div className="flex justify-start animate-fadeIn">
                <div className="bg-white border border-gray-200 shadow-sm rounded-2xl rounded-bl-none px-5 py-3">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse"></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse delay-75"></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse delay-150"></div>
                  </div>
                  <p className="text-xs text-gray-500 mt-2">AI 正在思考中...</p>
                </div>
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* 消息输入区域 - 固定在底部 */}
      <div className="sticky bottom-0 p-4 bg-gradient-to-t from-white via-white to-transparent pt-8">
        <div className="max-w-4xl mx-auto">
          <MessageInput
            onSendMessage={handleSendMessage}
            onAttachmentClick={handleAttachmentClick}
            onVoiceInputClick={handleVoiceInputClick}
            disabled={isLoading}
          />
          
          {/* 使用提示 */}
          <div className="text-center mt-4 text-sm text-gray-500">
            <p>
              {isLoading 
                ? 'AI正在回复中...' 
                : `支持流式响应和上下文记忆${currentConversationId ? `，会话ID: ${currentConversationId.slice(0, 8)}...` : ''}`}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}