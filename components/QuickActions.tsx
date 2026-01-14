"use client";

import React from 'react';
import {
  ImageIcon,
  PenTool,
  Languages,
  Code2,
  Search,
  Radio,
  LayoutGrid,
} from 'lucide-react';

interface QuickActionsProps {
  onActionClick?: (action: string) => void;
}

export default function QuickActions({ onActionClick }: QuickActionsProps) {
  const quickActions = [
    { 
      icon: <ImageIcon className="w-4 h-4 text-orange-400" />, 
      label: '图像生成',
      id: 'image_generation'
    },
    { 
      icon: <PenTool className="w-4 h-4 text-green-400" />, 
      label: '帮我写作',
      id: 'writing_assistant'
    },
    { 
      icon: <Languages className="w-4 h-4 text-blue-400" />, 
      label: '翻译',
      id: 'translation'
    },
    { 
      icon: <Code2 className="w-4 h-4 text-orange-500" />, 
      label: '编程',
      id: 'coding'
    },
    { 
      icon: <Search className="w-4 h-4 text-blue-500" />, 
      label: '深入研究',
      id: 'deep_research'
    },
    { 
      icon: <Radio className="w-4 h-4 text-purple-400" />, 
      label: 'AI 播客',
      id: 'ai_podcast'
    },
    { 
      icon: <LayoutGrid className="w-4 h-4 text-gray-500" />, 
      label: '更多',
      id: 'more'
    },
  ];

  const handleClick = (actionId: string, label: string) => {
    if (onActionClick) {
      onActionClick(actionId);
    }
    console.log(`点击了 ${label} 功能`);
  };

  return (
    <div className="flex flex-col items-center justify-center w-full px-4">
      {/* 标题可以放在这里，或者在外面控制 */}
      <h2 className="text-lg font-medium text-gray-600 mb-6">
        选择快捷功能
      </h2>
      
      {/* 功能卡片网格 */}
      <div className="flex flex-wrap justify-center gap-3 max-w-2xl">
        {quickActions.map((action) => (
          <button
            key={action.id}
            onClick={() => handleClick(action.id, action.label)}
            className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-100 rounded-2xl shadow-sm hover:shadow-md hover:border-gray-200 transition-all text-sm font-medium hover:scale-105 active:scale-95"
          >
            {action.icon}
            <span>{action.label}</span>
          </button>
        ))}
      </div>

      {/* 还可以添加一些说明文字 */}
      <p className="mt-6 text-sm text-gray-500 text-center max-w-md">
        点击任意卡片快速开始对话，或在下方的输入框中输入你的问题
      </p>
    </div>
  );
}