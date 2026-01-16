import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import '@chatui/core/dist/index.css';
import './globals.css'; // 你的自定义样式
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Nextalk",
  description: "AI智能会话系统，基于 LLM 的会话系统",
  keywords: ['AI', 'Chat', '助手', '智能对话'],
  icons: {
    icon: '/favicon.svg',
    shortcut: '/favicon.svg',
    apple: '/favicon.svg',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
