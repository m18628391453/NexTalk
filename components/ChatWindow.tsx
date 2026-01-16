"use client";

import React, { useState, useRef, useEffect } from 'react';
import {
  SquarePen,
  PanelLeft,
  Sparkles,
  LayoutGrid,
  Bell,
  MessageSquare,
  History,
  User,
  Search,
  ChevronRight
} from 'lucide-react';
import MessageInput from './MessageInput';
import QuickActions from './QuickActions';
import { chatService } from '../api/chat';
import { MarkdownRenderer } from './MarkdownRenderer';

// --- 类型定义 ---
interface ChatMessage {
  id: number;
  content: string;
  sender: 'user' | 'ai';
  message_id?: string;
  conversation_id?: string;
  created_at?: number;
}

interface ThinkingStatus {
  isActive: boolean;
  currentStep?: string;
  progress?: number;
}

// --- 模拟打字组件 ---
const Typing = () => (
  <div className="flex items-center space-x-1 py-2">
    <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
    <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
    <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"></div>
  </div>
);

export default function ChatWindow() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [currentConversationId, setCurrentConversationId] = useState<string>();
  const [thinkingStatus, setThinkingStatus] = useState<ThinkingStatus>({ isActive: false });

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController>(null);

  // 自动滚动
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, thinkingStatus]);

  // 发送消息逻辑 (复用你之前的 Dify 对接逻辑)
  const handleSendMessage = async (message: string) => {
    if (!message.trim()) return;
    const userMessage: ChatMessage = { id: Date.now(), content: message, sender: 'user' };
    setMessages(prev => [...prev, userMessage]);
    // 在 handleSendMessage 函数里
    setIsLoading(true);
    setThinkingStatus({ isActive: true, currentStep: '正在思考...', progress: 10 });
    if (abortControllerRef.current) abortControllerRef.current.abort();
    abortControllerRef.current = new AbortController();
    try {
      let accumulatedContent = '';
      const aiMessageId = Date.now() + 1;
      let hasCreatedAIMessage = false;
      let hasClearedThinking = false; // 新增一个标志位

      await chatService.sendMessageStream(
        {
          query: message,
          conversation_id: currentConversationId,
          user: 'demo_user_123',
          inputs: {},
          response_mode: 'streaming',
        },
        (chunk) => {
          if (chunk.event === 'message' && chunk.answer && !hasClearedThinking) {
            setThinkingStatus({ isActive: false });
            hasClearedThinking = true; // 标记已清除
          }

          if (chunk.event === 'message') {
            if (!hasCreatedAIMessage) {
              setMessages(prev => [...prev, { id: aiMessageId, content: '', sender: 'ai' }]);
              hasCreatedAIMessage = true;
            }
            accumulatedContent += chunk.answer || '';
            setMessages(prev => prev.map(msg =>
              msg.id === aiMessageId ? { ...msg, content: accumulatedContent, conversation_id: chunk.conversation_id } : msg
            ));
            if (chunk.conversation_id && !currentConversationId) setCurrentConversationId(chunk.conversation_id);
          }
          if (chunk.event === 'node_started') {
            // 如果还没有收到真正的回复，更新思考状态
            if (!hasClearedThinking) {
              setThinkingStatus(prev => ({ ...prev, currentStep: `${chunk.data?.title || '处理中'}...` }));
            }
          }
        },
        () => {
          setIsLoading(false);
          // 确保思考状态被清除
          setThinkingStatus({ isActive: false });
        },
        (err) => {
          console.error(err);
          setIsLoading(false);
          setThinkingStatus({ isActive: false });
        }
      );
    } catch (error) {
      setIsLoading(false);
      setThinkingStatus({ isActive: false });
    }
  };

  const handleNewConversation = () => {
    setMessages([]);
    setCurrentConversationId(undefined);
    setThinkingStatus({ isActive: false });
    if (abortControllerRef.current) abortControllerRef.current.abort();
  };

  // 渲染单条消息
  const renderMessage = (msg: ChatMessage) => {
    const isUser = msg.sender === 'user';

    return (
      <div key={msg.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-6 animate-in fade-in slide-in-from-bottom-2`}>
        <div className={`flex max-w-[90%] md:max-w-[80%] ${isUser ? 'flex-row-reverse' : 'flex-row'} gap-3`}>
          {/* 头像 */}
          <div className={`w-10 h-10 rounded-full flex-shrink-0 flex items-center justify-center text-[10px] shadow-sm ${isUser ? 'bg-blue-600 text-white' : 'bg-orange-100 text-orange-600'
            }`}>
            {isUser ? <User className="w-5 h-5" /> : 'AI'}
          </div>

          {/* 消息气泡 */}
          <div className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed shadow-sm transition-all ${isUser
            ? 'bg-[#1a73e8] text-white rounded-tr-none'
            : 'bg-white border border-gray-100 text-gray-800 rounded-tl-none'
            }`}>
            {/* 这里的逻辑是关键：如果是AI且没内容，显示打字动画；如果有内容，交给Markdown渲染 */}
            {isUser ? (
              <div className="whitespace-pre-wrap">{msg.content}</div>
            ) : (
              <div className="markdown-container min-w-[20px]">
                {msg.content ? (
                  <MarkdownRenderer content={msg.content} />
                ) : (
                  <Typing />
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="flex h-screen w-full bg-white text-[#1f1f1f] font-sans overflow-hidden">

      {/* --- 左侧边栏 (仅 PC 端显示) --- */}
      <aside className="hidden md:flex w-[260px] flex-col bg-[#f9f9f9] border-r border-gray-200/80">
        <div className="p-4 flex items-center justify-between">
          <div className="flex items-center gap-2 font-medium">
            <div className="w-7 h-7 bg-orange-100 rounded-lg flex items-center justify-center text-orange-600">
              <Sparkles className="w-4 h-4" />
            </div>
            <span className="text-sm">智能助手</span>
          </div>
          <LayoutGrid className="w-4 h-4 text-gray-400 cursor-pointer hover:text-gray-600" />
        </div>

        <div className="px-3 mb-4">
          <button
            onClick={handleNewConversation}
            className="w-full flex items-center justify-between px-3 py-2 bg-white border border-gray-200 rounded-xl text-blue-600 shadow-sm hover:shadow-md transition-all active:scale-95"
          >
            <div className="flex items-center gap-2 text-sm font-semibold">
              <SquarePen className="w-4 h-4" />
              <span>新对话</span>
            </div>
            <div className="flex items-center gap-0.5 opacity-40">
              <span className="text-[10px] border px-1 rounded">⌘</span>
              <span className="text-[10px] border px-1 rounded">K</span>
            </div>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-2 space-y-0.5">
          <p className="px-3 py-2 text-[11px] font-bold text-gray-400 uppercase tracking-wider">历史对话</p>
          {['生成图像', 'UniApp 数据存储', 'WebGL 教程', 'React 培训大纲'].map((item, i) => (
            <div key={i} className="group flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-gray-200/60 cursor-pointer transition-colors">
              <MessageSquare className="w-4 h-4 text-gray-400 group-hover:text-blue-500" />
              <span className="text-sm text-gray-600 truncate">{item}</span>
            </div>
          ))}
        </div>

        <div className="p-4 border-t border-gray-200">
          <div className="flex items-center gap-3 p-2 hover:bg-gray-200/50 rounded-xl cursor-pointer transition-colors">
            <div className="w-10 h-10 bg-purple-100 text-purple-600 rounded-full flex items-center justify-center font-bold text-xs">莲</div>
            <span className="text-sm font-medium flex-1">莲华君</span>
          </div>
        </div>
      </aside>

      {/* --- 右侧主区域 --- */}
      <div className="flex-1 flex flex-col min-w-0 relative bg-white">

        {/* 顶栏: 手机端显示完整，PC端只显示通知 */}
        <header className="flex items-center justify-between p-3 md:p-4 border-b border-gray-50 md:border-none">
          <button className="md:hidden p-2 hover:bg-gray-100 rounded-lg">
            <PanelLeft className="w-5 h-5 text-gray-500" />
          </button>
          <div className="md:hidden font-bold text-sm text-gray-700">智能助手</div>
          <div className="hidden md:block"></div> {/* 占位 */}
          <div className="flex items-center gap-2"></div>
        </header>

        {/* 聊天内容区 */}
        <main className="flex-1 overflow-y-auto">
          {messages.length === 0 ? (
            /* 初始状态 (还原设计稿九宫格) */
            <div className="h-full flex flex-col items-center justify-center px-6 max-w-4xl mx-auto">
              <h1 className="text-2xl md:text-3xl font-bold text-gray-800 mb-10 tracking-tight">
                有什么我能帮你的吗？
              </h1>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 w-full max-w-3xl">
                {[
                  '为什么洒水车爱放生日快乐歌？', '隔夜饭放凉再冷藏更安全吗？',
                  '苏打饼干上为什么要扎那么多洞？', '大熊猫为什么不冬眠？',
                  '哪些习惯能提升睡眠质量？', '写一段亮眼的红薯宣传文案',
                  '写一封条理清晰的邮件', '快递的“私密发货”能保密吗？',
                  '飞机窗户为什么大多是圆的？'
                ].map((text, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSendMessage(text)}
                    className="p-3.5 text-left text-[13px] text-gray-600 bg-[#f7f7f7] hover:bg-[#efefef] border border-transparent rounded-2xl transition-all"
                  >
                    {text}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            /* 对话列表 */
            <div className="max-w-3xl mx-auto px-4 py-6 md:px-0">
              {messages.map(renderMessage)}
              {thinkingStatus.isActive && !messages.find(m => m.id === Date.now() + 1) && (
                <div className="flex gap-3 mb-6">
                  <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center text-xs">AI</div>
                  <Typing />
                </div>
              )}
              <div ref={messagesEndRef} className="h-4" />
            </div>
          )}
        </main>

        {/* 底部输入框区 */}
        <footer className="w-full bg-gradient-to-t from-white via-white to-transparent pt-6 pb-4 md:pb-8 px-4">
          <div className="max-w-3xl mx-auto">
            <MessageInput
              onSendMessage={handleSendMessage}
              disabled={isLoading}
            />
            {/* 状态显示 */}
            <div className="h-6 mt-2 flex justify-center">
              {isLoading && (
                <div className="flex items-center gap-2 text-[11px] text-gray-400">
                  <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-pulse"></span>
                  <span>{thinkingStatus.currentStep}</span>
                </div>
              )}
            </div>
          </div>
        </footer>

      </div>
    </div>
  );
}