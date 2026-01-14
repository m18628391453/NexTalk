"use client";

import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneLight } from 'react-syntax-highlighter/dist/esm/styles/prism'; // 也可以用 oneDark

interface Props {
  content: string;
}

export const MarkdownRenderer = ({ content }: Props) => {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        // 自定义代码块渲染
        code({ node, inline, className, children, ...props }: any) {
          const match = /language-(\w+)/.exec(className || '');
          return !inline && match ? (
            <div className="my-4 rounded-lg overflow-hidden text-sm max-w-full">
              <div className="bg-gray-100 px-4 py-1.5 text-xs text-gray-500 border-b flex justify-between">
                <span>{match[1]}</span>
              </div>
              <SyntaxHighlighter
                style={oneLight}
                language={match[1]}
                PreTag="div"
                customStyle={{ margin: 0, padding: '1rem' }}
                {...props}
              >
                {String(children).replace(/\n$/, '')}
              </SyntaxHighlighter>
            </div>
          ) : (
            <code className="bg-gray-100 px-1.5 py-0.5 rounded text-red-500 font-mono text-sm" {...props}>
              {children}
            </code>
          );
        },
        // 优化列表样式
        ul: ({ children }) => <ul className="list-disc ml-6 my-2 space-y-1">{children}</ul>,
        ol: ({ children }) => <ol className="list-decimal ml-6 my-2 space-y-1">{children}</ol>,
        // 优化表格样式
        table: ({ children }) => (
          <div className="overflow-x-auto my-4">
            <table className="min-w-full border-collapse border border-gray-200 text-sm">
              {children}
            </table>
          </div>
        ),
        th: ({ children }) => <th className="border border-gray-200 bg-gray-50 px-4 py-2 font-semibold text-left">{children}</th>,
        td: ({ children }) => <td className="border border-gray-200 px-4 py-2">{children}</td>,
        // 链接样式
        a: ({ children, href }) => <a href={href} target="_blank" className="text-blue-600 hover:underline">{children}</a>,
        // 引用样式
        blockquote: ({ children }) => <blockquote className="border-l-4 border-gray-200 pl-4 italic my-2">{children}</blockquote>,
      }}
    >
      {content}
    </ReactMarkdown>
  );
};