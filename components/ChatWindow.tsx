"use client";

import React, { useState, useRef, useEffect } from 'react';
import {
  SquarePen,
  PanelLeft,
  Sparkles,
  Brain,
  Zap,
  Loader2,
  Clock,
  CheckCircle,
  XCircle,
} from 'lucide-react';
import MessageInput from './MessageInput';
import QuickActions from './QuickActions';
import { chatService } from '../api/chat';

// Typing组件 - 模拟打字效果
const Typing = () => {
  return (
    <div className="flex items-center space-x-1">
      <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse"></div>
      <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse delay-75"></div>
      <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse delay-150"></div>
    </div>
  );
};

interface ChatMessage {
  id: number;
  content: string;
  sender: 'user' | 'ai';
  message_id?: string;
  conversation_id?: string;
  created_at?: number;
  isThinking?: boolean;
  thinkingSteps?: string[];
  nodeEvents?: Array<{
    event: string;
    data: any;
    timestamp: number;
  }>;
}

interface ThinkingStatus {
  isActive: boolean;
  currentNode?: string;
  currentStep?: string;
  progress?: number;
  steps?: string[];
  lastUpdate?: number;
}

export default function ChatWindow() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [currentConversationId, setCurrentConversationId] = useState<string>();
  const [currentTaskId, setCurrentTaskId] = useState<string>();
  const [thinkingStatus, setThinkingStatus] = useState<ThinkingStatus>({ isActive: false });
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController>(null);

  // 自动滚动到底部
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // 处理发送消息
  const handleSendMessage = async (message: string) => {
    console.log('发送消息:', message);
    
    // 添加用户消息
    const userMessage: ChatMessage = {
      id: Date.now(),
      content: message,
      sender: 'user',
    };
    setMessages(prev => [...prev, userMessage]);
    
    // 准备AI消息占位 - 不立即显示，等待思考状态
    const aiMessageId = Date.now() + 1;
    
    setIsLoading(true);
    setThinkingStatus({
      isActive: true,
      steps: ['开始思考...'],
      progress: 0,
      lastUpdate: Date.now(),
    });
    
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
      let currentAIMessageId = aiMessageId;
      let nodeEvents: Array<{event: string, data: any, timestamp: number}> = [];
      let hasCreatedAIMessage = false;
      
      await chatService.sendMessageStream(
        {
          query: message,
          conversation_id: currentConversationId,
          user: 'demo_user_123',
          inputs: {},
          response_mode: 'streaming',
        },
        (chunk) => {
          console.log('处理数据块:', chunk.event);
          
          switch (chunk.event) {
            case 'workflow_started':
              setThinkingStatus(prev => ({
                ...prev,
                currentStep: '工作流开始执行',
                progress: 10,
                lastUpdate: Date.now(),
              }));
              nodeEvents.push({
                event: 'workflow_started',
                data: chunk,
                timestamp: Date.now(),
              });
              break;
              
            case 'node_started':
              const nodeName = chunk.data?.title || '未知节点';
              setThinkingStatus(prev => ({
                ...prev,
                currentNode: nodeName,
                currentStep: `${nodeName} 执行中`,
                progress: Math.min((prev.progress || 0) + 15, 70),
                lastUpdate: Date.now(),
              }));
              nodeEvents.push({
                event: 'node_started',
                data: chunk,
                timestamp: Date.now(),
              });
              break;
              
            case 'node_finished':
              const finishedNode = chunk.data?.title || '未知节点';
              const status = chunk.data?.status;
              const statusIcon = status === 'succeeded' ? '✅' : status === 'failed' ? '❌' : '⏳';
              
              setThinkingStatus(prev => ({
                ...prev,
                currentNode: undefined,
                currentStep: `${statusIcon} ${finishedNode} 完成`,
                progress: Math.min((prev.progress || 0) + 10, 80),
                lastUpdate: Date.now(),
              }));
              nodeEvents.push({
                event: 'node_finished',
                data: chunk,
                timestamp: Date.now(),
              });
              break;
              
            case 'message':
              // 第一次收到message事件时，创建AI消息
              if (!hasCreatedAIMessage) {
                const aiMessage: ChatMessage = {
                  id: currentAIMessageId,
                  content: '',
                  sender: 'ai',
                  isThinking: false, // 不显示思考状态，直接显示Typing
                  nodeEvents: [...nodeEvents],
                };
                setMessages(prev => [...prev, aiMessage]);
                hasCreatedAIMessage = true;
              }
              
              // 累积文本内容
              accumulatedContent += chunk.answer || '';
              messageId = chunk.message_id;
              conversationId = chunk.conversation_id;
              
              setMessages(prev => 
                prev.map(msg => 
                  msg.id === currentAIMessageId 
                    ? { 
                        ...msg, 
                        content: accumulatedContent,
                        message_id: messageId,
                        conversation_id: conversationId,
                        created_at: chunk.created_at,
                      } 
                    : msg
                )
              );
              
              // 更新会话ID
              if (conversationId && !currentConversationId) {
                setCurrentConversationId(conversationId);
              }
              
              if (chunk.task_id) {
                setCurrentTaskId(chunk.task_id);
              }
              break;
              
            case 'message_end':
              console.log('收到消息结束事件:', chunk);
              setIsLoading(false);
              setThinkingStatus({ isActive: false });
              break;
              
            case 'workflow_finished':
              setThinkingStatus(prev => ({
                ...prev,
                currentStep: '工作流执行完成',
                progress: 100,
                lastUpdate: Date.now(),
              }));
              break;
              
            case 'error':
              console.error('流式错误:', chunk);
              setIsLoading(false);
              setThinkingStatus({ isActive: false });
              
              // 创建错误消息
              const errorMessage: ChatMessage = {
                id: currentAIMessageId,
                content: `抱歉，发生错误: ${chunk.message || '未知错误'}`,
                sender: 'ai',
                isThinking: false,
              };
              setMessages(prev => [...prev, errorMessage]);
              break;
              
            default:
              console.log('其他事件:', chunk.event, chunk);
          }
        },
        () => {
          console.log('流式响应完成回调');
          setIsLoading(false);
          setThinkingStatus({ isActive: false });
        },
        (error) => {
          console.error('流式请求失败:', error);
          setIsLoading(false);
          setThinkingStatus({ isActive: false });
          
          // 如果错误，创建错误消息
          const errorMessage: ChatMessage = {
            id: currentAIMessageId,
            content: error instanceof Error 
              ? `抱歉，请求失败: ${error.message}` 
              : '抱歉，网络请求失败，请重试。',
            sender: 'ai',
            isThinking: false,
          };
          setMessages(prev => {
            const existingMsg = prev.find(msg => msg.id === currentAIMessageId);
            if (existingMsg) {
              return prev.map(msg => 
                msg.id === currentAIMessageId 
                  ? { ...msg, content: errorMessage.content }
                  : msg
              );
            }
            return [...prev, errorMessage];
          });
        }
      );
    } catch (error) {
      console.error('发送消息失败:', error);
      setIsLoading(false);
      setThinkingStatus({ isActive: false });
      
      const errorMessage: ChatMessage = {
        id: aiMessageId,
        content: error instanceof Error 
          ? `抱歉，请求失败: ${error.message}` 
          : '抱歉，请求失败，请重试。',
        sender: 'ai',
        isThinking: false,
      };
      setMessages(prev => [...prev, errorMessage]);
    }
  };

  // 渲染消息
  const renderMessage = (msg: ChatMessage) => {
    const isUser = msg.sender === 'user';
    const isLatestUserMessage = !isUser && isLoading && messages[messages.length - 1]?.id === msg.id;
    const showTyping = isLatestUserMessage && !msg.content;

    return (
      <div
        key={msg.id}
        className={`flex ${isUser ? 'justify-end' : 'justify-start'} animate-fadeIn mb-4`}
      >
        <div
          className={`max-w-[80%] rounded-2xl px-4 py-3 ${
            isUser
              ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-br-none shadow-lg'
              : 'bg-white border border-gray-200 shadow-sm rounded-bl-none'
          }`}
        >
          {showTyping ? (
            <div className="Message-content py-2">
              <Typing />
            </div>
          ) : (
            <>
              <div className="whitespace-pre-wrap">{msg.content}</div>
              
              {msg.created_at && (
                <div className={`flex items-center justify-between mt-2 pt-2 ${isUser ? 'border-blue-500/30' : 'border-gray-200'}`}>
                  <p className={`text-xs ${isUser ? 'text-blue-200' : 'text-gray-500'}`}>
                    {new Date(msg.created_at * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                  {!isUser && msg.content && (
                    <Sparkles className="w-3 h-3 text-gray-400" />
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    );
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
  };

  const handleVoiceInputClick = () => {
    console.log('点击了语音输入按钮');
  };

  const handleNewConversation = () => {
    setMessages([]);
    setCurrentConversationId(undefined);
    setCurrentTaskId(undefined);
    setThinkingStatus({ isActive: false });
    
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
    
    @keyframes slideDown {
      from { transform: translate(-50%, -10px); opacity: 0; }
      to { transform: translate(-50%, 0); opacity: 1; }
    }
    .animate-slideDown {
      animation: slideDown 0.3s ease-out;
    }
    
    @keyframes typingBounce {
      0%, 60%, 100% { transform: translateY(0); }
      30% { transform: translateY(-4px); }
    }
    .animate-typing-bounce {
      animation: typingBounce 1.4s infinite ease-in-out;
    }
    .animate-typing-bounce:nth-child(2) {
      animation-delay: 0.2s;
    }
    .animate-typing-bounce:nth-child(3) {
      animation-delay: 0.4s;
    }
  `;

  // 改进的Typing组件
  const EnhancedTyping = () => {
    return (
      <div className="flex items-center space-x-1">
        <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-typing-bounce"></div>
        <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-typing-bounce"></div>
        <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-typing-bounce"></div>
      </div>
    );
  };

  return (
    <div className="flex flex-col w-full h-screen bg-gradient-to-b from-gray-50 to-gray-100 text-[#1a1a1a]">
      <style>{styles}</style>
      
      {/* 顶部导航栏 */}
      <header className="flex items-center justify-between p-3 border-b border-gray-200 bg-white/95 backdrop-blur-md sticky top-0 z-10 shadow-sm">
        <button 
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors group"
          title="展开侧边栏"
          onClick={() => console.log('展开侧边栏')}
        >
          <PanelLeft className="w-5 h-5 text-gray-600 group-hover:text-blue-600 transition-colors" />
        </button>
        
        <div className="flex flex-col items-center">
          <div className="flex items-center gap-2">
            <div>
              <h1 className="text-base font-semibold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                AI助手
              </h1>
            </div>
          </div>
        </div>
        
        <button 
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg transition-all ${
            isLoading 
              ? 'text-gray-400 bg-gray-100 cursor-not-allowed' 
              : 'text-blue-600 bg-blue-50 hover:bg-blue-100 hover:shadow active:scale-95'
          }`}
          onClick={handleNewConversation}
          disabled={isLoading}
          title={isLoading ? "等待回复完成后可开始新对话" : "开始新对话"}
        >
          <SquarePen className="w-3.5 h-3.5" />
          <span>新对话</span>
        </button>
      </header>

      {/* 消息历史区域 */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6 pt-16">
        {messages.length === 0 ? (
          // 初始状态：显示欢迎信息和快捷功能
          <div className="flex flex-col items-center justify-center h-full -mt-12 px-4">
            <div className="text-center mb-8">
              <h1 className="text-2xl font-bold mb-2 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                智能助手
              </h1>
              <p className="text-gray-600 text-sm max-w-sm">
                基于工作流引擎的AI助手，为您提供精准服务
              </p>
            </div>
            
            {/* 快捷功能卡片 */}
            <div className="w-full max-w-3xl">
              <QuickActions onActionClick={handleQuickAction} />
            </div>
          </div>
        ) : (
          // 有消息时的显示
          <div className="max-w-3xl mx-auto">
            {/* 消息列表 */}
            <div className="space-y-3">
              {messages.map(renderMessage)}
            </div>
            
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* 消息输入区域 */}
      <div className="sticky bottom-0 p-4 bg-gradient-to-t from-white via-white to-transparent pt-4">
        <div className="max-w-3xl mx-auto">
          <MessageInput
            onSendMessage={handleSendMessage}
            onAttachmentClick={handleAttachmentClick}
            onVoiceInputClick={handleVoiceInputClick}
            disabled={isLoading}
          />
          
          {/* 底部提示 */}
          <div className="text-center mt-3">
            <div className="inline-flex items-center gap-1.5 text-xs text-gray-500">
              {isLoading ? (
                <>
                  <div className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-pulse"></div>
                  <span>  { 'AI正在处理, ' + thinkingStatus.currentStep + ', 处理进度：' + thinkingStatus.progress + '% ...' } </span>
                </>
              ) : thinkingStatus.isActive ? (
                <>
                  <div className="w-1.5 h-1.5 bg-purple-500 rounded-full animate-pulse"></div>
                  <span>深度思考中</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3 h-3 text-gray-400" />
                  <span>
                    {currentConversationId 
                      ? '上下文记忆已启用'
                      : '支持深度思考和上下文记忆'}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}