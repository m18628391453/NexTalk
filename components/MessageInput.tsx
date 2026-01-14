"use client";

import React, { useState } from 'react';
import {
  Paperclip,
  Mic,
  ArrowUp,
  Atom,
} from 'lucide-react';

interface MessageInputProps {
  onSendMessage: (message: string) => void;
  placeholder?: string;
  initialValue?: string;
  onAttachmentClick?: () => void;
  onVoiceInputClick?: () => void;
  disabled?: boolean;
}

export default function MessageInput({
  onSendMessage,
  placeholder = "发消息或输入'/'选择技能",
  initialValue = "",
  onAttachmentClick,
  onVoiceInputClick,
  disabled = false,
}: MessageInputProps) {
  const [inputValue, setInputValue] = useState(initialValue);
  const [isDeepThinking, setIsDeepThinking] = useState(false);

  const handleSend = () => {
    if (inputValue.trim() && !disabled) {
      onSendMessage(inputValue);
      setInputValue('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    
    // 支持 Ctrl+Enter 或 Cmd+Enter 发送
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      handleSend();
    }
    // 支持 Enter 发送（默认行为是换行，这里我们改为发送）
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // 添加样式动画
  const styles = `
    @keyframes spin-slow {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }
    .animate-spin-slow {
      animation: spin-slow 3s linear infinite;
    }
    
    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.5; }
    }
    .animate-pulse {
      animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
    }

    .textarea-container {
      height: 65px !important;
      max-height: 65px !important;
    }
  `;

  return (
    <>
      <style>{styles}</style>
      <div className={`w-full bg-white rounded-xl border border-gray-200 shadow-sm p-2 focus-within:shadow-md transition-all duration-200 ${
        disabled ? 'opacity-75' : ''
      }`}>
        <div className="relative textarea-container">
          <textarea
            className="w-full resize-none outline-none text-sm min-h-[36px] max-h-20 px-2 py-1 placeholder-gray-400 bg-transparent"
            placeholder={disabled ? "AI正在回复中..." : placeholder}
            value={inputValue}
            onChange={(e) => !disabled && setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
            disabled={disabled}
          />
          
          {/* 输入框下方的辅助文本 */}
          <div className="text-xs text-gray-400 mt-0.5 px-2">
            {disabled 
              ? '请等待AI回复完成...' 
              : 'Enter发送，Shift+Enter换行'}
          </div>
        </div>
        
        <div className="flex items-center justify-between mt-2">
          <div className="flex items-center gap-1.5">
            {/* 附件按钮 - 调大25% */}
            <button 
              onClick={onAttachmentClick}
              disabled={disabled}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors border border-gray-100 hover:border-gray-300 disabled:opacity-50 disabled:cursor-not-allowed"
              title={disabled ? "等待回复中" : "添加附件"}
            >
              <Paperclip className="w-4 h-4 text-gray-500" />
            </button>
            
            {/* 深度思考切换按钮 - 调大25% */}
            <button 
              onClick={() => !disabled && setIsDeepThinking(!isDeepThinking)}
              disabled={disabled}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-all text-sm ${
                isDeepThinking 
                ? 'bg-blue-50 border-blue-200 text-blue-600 shadow-sm' 
                : 'bg-white border-gray-100 text-gray-700 hover:bg-gray-50 hover:border-gray-300'
              } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
              title={disabled ? "等待回复中" : (isDeepThinking ? "关闭深度思考" : "开启深度思考")}
            >
              <Atom className={`w-4 h-4 ${isDeepThinking ? 'animate-spin-slow' : ''}`} />
              <span className="font-medium">深度思考</span>
              {isDeepThinking && (
                <span className="w-2 h-2 bg-blue-500 rounded-full animate-pulse ml-1"></span>
              )}
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            {/* 语音输入按钮 - 调大25% */}
            <button 
              onClick={onVoiceInputClick}
              disabled={disabled}
              className="p-1.5 hover:bg-gray-100 rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              title={disabled ? "等待回复中" : "语音输入"}
            >
              <Mic className="w-5.5 h-5.5 text-gray-400 hover:text-blue-500" />
            </button>
            
            <div className="w-[1px] h-5 bg-gray-200 mx-1" />
            
            {/* 发送按钮 - 调大25% */}
            <button 
              onClick={handleSend}
              disabled={!inputValue.trim() || disabled}
              className={`p-2.5 rounded-full transition-all ${
                inputValue.trim() && !disabled
                  ? 'bg-blue-600 text-white shadow hover:bg-blue-700 active:scale-95' 
                  : 'bg-gray-200 text-gray-400 cursor-not-allowed'
              }`}
              title={
                disabled ? "等待回复中" 
                : !inputValue.trim() ? "请输入消息" 
                : "发送消息"
              }
            >
              <ArrowUp className="w-5 h-5 stroke-[2px]" />
            </button>
          </div>
        </div>
      </div>
    </>
  );
}