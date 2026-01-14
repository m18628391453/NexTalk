"use client"; // 确保父级也是客户端组件

import dynamic from 'next/dynamic';

// 使用 dynamic 动态导入 ChatWindow，并禁用服务端渲染
const ChatWindow = dynamic(() => import('@/components/ChatWindow'), { 
  ssr: false,
  loading: () => (
    <div className="h-screen w-full flex items-center justify-center">
      <div className="animate-pulse text-gray-400">正在初始化聊天界面...</div>
    </div>
  )
});

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-between">
      <ChatWindow />
    </main>
  );
}