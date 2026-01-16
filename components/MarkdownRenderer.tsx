"use client";

import React, { memo, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneLight } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { Copy, Check } from 'lucide-react';

interface Props {
  content: string;
}

// 注册常用语言（按需加载）
const supportedLanguages = ['javascript', 'typescript', 'python', 'java', 'css', 'html', 'bash', 'json', 'markdown', 'yaml'];

export const MarkdownRenderer = memo(({ content }: Props) => {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const handleCopyCode = async (code: string, language: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(language);
      setTimeout(() => setCopiedCode(null), 2000);
    } catch (err) {
      console.error('Failed to copy code:', err);
    }
  };

  return (
    <div className="markdown-body">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          // 自定义代码块渲染
          code({ node, inline, className, children, ...props }: any) {
            const match = /language-(\w+)/.exec(className || '');
            const language = match ? match[1].toLowerCase() : 'text';
            const code = String(children).replace(/\n$/, '');
            
            if (!inline && match) {
              const isSupported = supportedLanguages.includes(language);
              
              return (
                <div className="my-4 rounded-lg overflow-hidden border border-gray-200 shadow-sm">
                  <div className="flex items-center justify-between bg-gray-50 px-4 py-2 border-b border-gray-200">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-gray-600">
                        {isSupported ? language : 'code'}
                      </span>
                      {code.split('\n').length > 1 && (
                        <span className="text-xs text-gray-400">
                          {code.split('\n').length} 行
                        </span>
                      )}
                    </div>
                    <button
                      onClick={() => handleCopyCode(code, language)}
                      className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700 px-2 py-1 rounded hover:bg-gray-100 transition-colors"
                      title="复制代码"
                    >
                      {copiedCode === language ? (
                        <>
                          <Check className="w-3 h-3" />
                          <span>已复制</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>复制</span>
                        </>
                      )}
                    </button>
                  </div>
                  <SyntaxHighlighter
                    style={oneLight}
                    language={isSupported ? language : 'text'}
                    PreTag="div"
                    customStyle={{
                      margin: 0,
                      padding: '1rem',
                      fontSize: '0.875rem',
                      lineHeight: '1.6',
                      backgroundColor: '#fafafa',
                    }}
                    showLineNumbers={code.split('\n').length > 5}
                    {...props}
                  >
                    {code}
                  </SyntaxHighlighter>
                </div>
              );
            }
            
            // 行内代码
            return (
              <code
                className="bg-gray-100 px-1.5 py-0.5 rounded text-red-600 font-mono text-sm border border-gray-200"
                {...props}
              >
                {children}
              </code>
            );
          },
          
          // 优化标题样式
          h1: ({ children }) => <h1 className="text-2xl font-bold mt-6 mb-4 pb-2 border-b border-gray-200 text-gray-800">{children}</h1>,
          h2: ({ children }) => <h2 className="text-xl font-bold mt-5 mb-3 text-gray-800">{children}</h2>,
          h3: ({ children }) => <h3 className="text-lg font-semibold mt-4 mb-2 text-gray-800">{children}</h3>,
          h4: ({ children }) => <h4 className="text-base font-semibold mt-3 mb-2 text-gray-700">{children}</h4>,
          
          // 优化段落样式
          p: ({ children }) => <p className="my-3 leading-relaxed text-gray-700">{children}</p>,
          
          // 优化列表样式
          ul: ({ children }) => <ul className="list-disc ml-6 my-3 space-y-1.5 text-gray-700">{children}</ul>,
          ol: ({ children }) => <ol className="list-decimal ml-6 my-3 space-y-1.5 text-gray-700">{children}</ol>,
          li: ({ children }) => <li className="pl-1">{children}</li>,
          
          // 优化表格样式
          table: ({ children }) => (
            <div className="overflow-x-auto my-4 rounded-lg border border-gray-200">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => <thead className="bg-gray-50">{children}</thead>,
          tbody: ({ children }) => <tbody className="divide-y divide-gray-100">{children}</tbody>,
          th: ({ children }) => <th className="px-4 py-3 text-left font-semibold text-gray-700">{children}</th>,
          td: ({ children }) => <td className="px-4 py-3 text-gray-600">{children}</td>,
          tr: ({ children }) => <tr className="hover:bg-gray-50 transition-colors">{children}</tr>,
          
          // 链接样式
          a: ({ children, href }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:text-blue-800 underline hover:no-underline transition-colors"
            >
              {children}
            </a>
          ),
          
          // 引用样式
          blockquote: ({ children }) => (
            <blockquote className="border-l-4 border-blue-300 pl-4 py-2 my-3 bg-blue-50/50 italic text-gray-700">
              {children}
            </blockquote>
          ),
          
          // 分隔线
          hr: () => <hr className="my-6 border-gray-200" />,
          
          // 图片样式
          img: ({ src, alt }) => (
            <div className="my-4">
              <img
                src={src}
                alt={alt || '图片'}
                className="max-w-full h-auto rounded-lg border border-gray-200 shadow-sm"
                loading="lazy"
              />
              {alt && (
                <p className="text-center text-sm text-gray-500 mt-2">{alt}</p>
              )}
            </div>
          ),
          
          // 强调样式
          strong: ({ children }) => <strong className="font-semibold text-gray-800">{children}</strong>,
          em: ({ children }) => <em className="italic text-gray-700">{children}</em>,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
});

MarkdownRenderer.displayName = 'MarkdownRenderer';