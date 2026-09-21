"use client";

import React, { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Check, Copy, ExternalLink } from "lucide-react";

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

export default function MarkdownRenderer({ content, className = "" }: MarkdownRendererProps) {
  if (!content || !content.trim()) {
    return (
      <p className="text-slate-400 italic text-xs">No content to preview.</p>
    );
  }

  return (
    <div className={`prose prose-slate max-w-none text-slate-800 leading-relaxed ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ node, ...props }) => (
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-6 mb-3 pb-2 border-b border-slate-200" {...props} />
          ),
          h2: ({ node, ...props }) => (
            <h2 className="text-xl font-bold text-slate-900 tracking-tight mt-5 mb-2.5 pb-1.5 border-b border-slate-100" {...props} />
          ),
          h3: ({ node, ...props }) => (
            <h3 className="text-lg font-semibold text-slate-800 tracking-tight mt-4 mb-2" {...props} />
          ),
          h4: ({ node, ...props }) => (
            <h4 className="text-base font-semibold text-slate-800 mt-3 mb-1.5" {...props} />
          ),
          h5: ({ node, ...props }) => (
            <h5 className="text-sm font-semibold text-slate-700 mt-3 mb-1" {...props} />
          ),
          h6: ({ node, ...props }) => (
            <h6 className="text-xs font-semibold text-slate-600 uppercase tracking-wider mt-2 mb-1" {...props} />
          ),
          p: ({ node, ...props }) => (
            <p className="my-2.5 text-sm leading-relaxed text-slate-700" {...props} />
          ),
          ul: ({ node, ...props }) => (
            <ul className="list-disc list-outside pl-5 my-2.5 space-y-1 text-sm text-slate-700" {...props} />
          ),
          ol: ({ node, ...props }) => (
            <ol className="list-decimal list-outside pl-5 my-2.5 space-y-1 text-sm text-slate-700" {...props} />
          ),
          li: ({ node, children, ...props }) => (
            <li className="leading-relaxed pl-1" {...props}>
              {children}
            </li>
          ),
          blockquote: ({ node, ...props }) => (
            <blockquote
              className="border-l-4 border-[#2F8CFF] bg-blue-50/50 my-3 pl-4 pr-3 py-2 rounded-r-xl text-slate-700 text-sm italic font-normal"
              {...props}
            />
          ),
          // Tables
          table: ({ node, ...props }) => (
            <div className="my-5 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-2xs">
              <table className="w-full text-left text-xs border-collapse min-w-[500px]" {...props} />
            </div>
          ),
          thead: ({ node, ...props }) => (
            <thead className="bg-slate-50/90 border-b border-slate-200 text-slate-600 font-semibold uppercase text-[11px] tracking-wider" {...props} />
          ),
          tbody: ({ node, ...props }) => (
            <tbody className="divide-y divide-slate-100 text-slate-700 text-xs" {...props} />
          ),
          tr: ({ node, ...props }) => (
            <tr className="hover:bg-blue-50/30 transition-colors" {...props} />
          ),
          th: ({ node, ...props }) => (
            <th className="px-4 py-3 font-semibold text-slate-800 whitespace-nowrap" {...props} />
          ),
          td: ({ node, ...props }) => (
            <td className="px-4 py-3 text-slate-700 align-middle" {...props} />
          ),
          hr: ({ node, ...props }) => (
            <hr className="my-6 border-t border-slate-200" {...props} />
          ),
          a: ({ node, href, children, ...props }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#2F8CFF] hover:text-[#1E7BE6] underline font-medium inline-flex items-center gap-0.5 hover:underline"
              {...props}
            >
              <span>{children}</span>
              <ExternalLink className="w-3 h-3 inline-block ml-0.5 opacity-70" />
            </a>
          ),
          input: ({ node, type, checked, ...props }) => {
            if (type === "checkbox") {
              return (
                <input
                  type="checkbox"
                  checked={checked}
                  readOnly
                  className="mr-2 rounded border-slate-300 text-[#2F8CFF] focus:ring-0 focus:outline-none align-middle"
                  {...props}
                />
              );
            }
            return <input type={type} {...props} />;
          },
          // Code handling (Inline vs Block)
          code: ({ node, className, children, ...props }) => {
            const match = /language-(\w+)/.exec(className || "");
            const isCodeBlock = match || String(children).includes("\n");

            if (!isCodeBlock) {
              // Compact, elegant inline code pill (works seamlessly inside tables & text)
              return (
                <code
                  className="px-1.5 py-0.5 mx-0.5 rounded-md bg-slate-100 text-[#1E7BE6] font-mono text-[11px] font-semibold border border-slate-200/80 inline-block align-middle"
                  {...props}
                >
                  {children}
                </code>
              );
            }

            // Multi-line code block with header and copy button
            const lang = match ? match[1] : "";
            const codeString = String(children).replace(/\n$/, "");

            return <CodeBlockComponent lang={lang} codeString={codeString} children={children} />;
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

function CodeBlockComponent({
  lang,
  codeString,
  children,
}: {
  lang: string;
  codeString: string;
  children: React.ReactNode;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(codeString);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="relative group my-4 rounded-xl overflow-hidden border border-slate-800 bg-slate-900 text-slate-100 shadow-xs">
      <div className="flex items-center justify-between px-4 py-2 bg-slate-800/90 border-b border-slate-700/60 text-xs text-slate-400 font-mono">
        <span className="uppercase tracking-wider font-semibold text-[11px] text-slate-300">
          {lang || "code"}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-700/70 hover:bg-slate-700 text-slate-300 hover:text-white transition-all text-[11px] cursor-pointer"
          title="Copy code"
        >
          {copied ? (
            <>
              <Check className="w-3 h-3 text-emerald-400" />
              <span className="text-emerald-400 font-medium">Copied!</span>
            </>
          ) : (
            <>
              <Copy className="w-3 h-3" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <div className="p-4 overflow-x-auto text-[13px] font-mono leading-relaxed">
        <pre className="!bg-transparent !p-0 !m-0">
          <code>{children}</code>
        </pre>
      </div>
    </div>
  );
}
