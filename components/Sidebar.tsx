"use client";
import React from 'react';
import { SquarePen, MessageSquare, User, Bell, LayoutGrid } from 'lucide-react';

interface SidebarProps {
  conversations: any[];
  onNewChat: () => void;
  currentId?: string;
}

export default function Sidebar({ conversations, onNewChat, currentId }: SidebarProps) {
  return (
    <aside className="hidden md:flex flex-col w-[260px] h-screen bg-[#f9f9f9] border-r border-gray-200">
      {/* 顶部用户信息 */}
      <div className="p-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center text-xs">豆</div>
          <span className="font-medium text-sm">豆包</span>
        </div>
        <LayoutGrid className="w-4 h-4 text-gray-400 cursor-pointer" />
      </div>

      {/* 新对话按钮 */}
      <div className="px-3 mb-2">
        <button 
          onClick={onNewChat}
          className="w-full flex items-center justify-between px-3 py-2 bg-white border border-gray-200 rounded-lg text-blue-600 shadow-sm hover:bg-gray-50 transition-all"
        >
          <div className="flex items-center gap-2 text-sm font-medium">
            <SquarePen className="w-4 h-4" />
            <span>新对话</span>
          </div>
          <span className="text-[10px] text-gray-400 border px-1 rounded">⌘ K</span>
        </button>
      </div>

      {/* 历史记录列表 */}
      <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1">
        <div className="text-[12px] text-gray-500 px-3 py-2">历史对话</div>
        {/* 这里根据实际数据 map，奶奶先写个 Demo */}
        {['生成图像', 'UniApp 数据存储', 'WebGL 3D 教程'].map((item, idx) => (
          <div key={idx} className="group flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-200 cursor-pointer text-sm text-gray-700">
            <MessageSquare className="w-4 h-4 text-gray-400" />
            <span className="truncate">{item}</span>
          </div>
        ))}
      </div>

      {/* 底部用户信息 */}
      <div className="p-4 border-t border-gray-200">
        <div className="flex items-center gap-2 cursor-pointer hover:bg-gray-200 p-2 rounded-lg transition-colors">
          <div className="w-8 h-8 bg-purple-200 rounded-full flex items-center justify-center text-xs">莲</div>
          <span className="text-sm font-medium flex-1">莲华君</span>
        </div>
      </div>
    </aside>
  );
}