"use client";

import React, { useMemo, useState } from "react";
import ReactMarkdown, { defaultUrlTransform } from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import { Check, Copy, ExternalLink } from "lucide-react";
import MermaidDiagram from "@/components/MermaidDiagram";
import MarkdownImage from "@/components/MarkdownImage";

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

const MERMAID_HEADER_RE =
  /^(?:sequenceDiagram|flowchart(?:\s+(?:TD|TB|BT|RL|LR))?|graph\s+(?:TD|TB|BT|RL|LR)|classDiagram(?:-v2)?|stateDiagram(?:-v2)?|erDiagram|gantt|pie(?:\s+showData)?|journey|gitGraph|mindmap|timeline|quadrantChart|requirementDiagram|xychart-beta|sankey-beta|block-beta|kanban|architecture-beta|packet-beta|C4Context|C4Container|C4Component|C4Dynamic|C4Deployment)(?:\s|$)/;

const UNFENCED_MERMAID_START_RE =
  /^(?:sequenceDiagram|flowchart\s+(?:TD|TB|BT|RL|LR)|graph\s+(?:TD|TB|BT|RL|LR)|classDiagram(?:-v2)?|stateDiagram(?:-v2)?|erDiagram|gantt|pie(?:\s+showData)?(?:\s+title\s+.+)?|journey|gitGraph|mindmap|timeline|quadrantChart|requirementDiagram|xychart-beta|sankey-beta|block-beta|kanban|architecture-beta|packet-beta|C4Context|C4Container|C4Component|C4Dynamic|C4Deployment)\s*$/;

const MARKDOWN_BOUNDARY_RE =
  /^(?:#{1,6}\s|>\s|```|~~~|[-*+]\s|\d+\.\s|\|)/;

const MERMAID_BODY_LINE_RE =
  /(?:-->|->|->>|-->>|-x|--x|-\)|--\)|==>|\.-+->|<-+>|---|\|\|--|\}o--|o\|--|\|\.\.)|^(?:participant|actor|activate|deactivate|note\s+(?:left|right|over)|loop\b|alt\b|else\b|opt\b|par\b|and\b|critical\b|option\b|break\b|rect\b|end\b|autonumber\b|subgraph\b|direction\b|classDef\b|class\b|style\b|linkStyle\b|click\b|state\b|title\b|dateFormat\b|axisFormat\b|section\b|x-axis\b|y-axis\b|bar\b|line\b|accTitle:|accDescr:|%%|\}$|\{$)|^"[^"]+"\s*:\s*\d|^[A-Za-z0-9_-]+\s*(?:\[|\(|\{)/i;

function isMermaidContinuationLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed) return false;
  if (MARKDOWN_BOUNDARY_RE.test(trimmed)) return false;
  if (/^\s+\S/.test(line)) return true;
  return MERMAID_BODY_LINE_RE.test(trimmed);
}

/**
 * Detects raw unfenced Mermaid diagrams (e.g. copied directly from ChatGPT's diagram Copy button)
 * and wraps them in ```mermaid ... ``` fences so ReactMarkdown renders them as MermaidDiagram.
 */
function wrapUnfencedMermaidBlocks(segment: string): string {
  const lines = segment.split("\n");
  const out: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const trimmed = lines[i].trim();

    if (UNFENCED_MERMAID_START_RE.test(trimmed)) {
      const blockLines: string[] = [lines[i].trimStart()];
      let bodyLineCount = 0;
      let j = i + 1;

      while (j < lines.length) {
        const candidate = lines[j];
        if (candidate.trim() === "") {
          let k = j + 1;
          while (k < lines.length && lines[k].trim() === "") {
            k++;
          }
          if (k < lines.length && isMermaidContinuationLine(lines[k])) {
            while (j < k) {
              blockLines.push("");
              j++;
            }
            continue;
          }
          break;
        }

        if (isMermaidContinuationLine(candidate)) {
          blockLines.push(candidate);
          bodyLineCount++;
          j++;
        } else {
          break;
        }
      }

      if (bodyLineCount > 0) {
        out.push("", "```mermaid", ...blockLines, "```", "");
        i = j;
        continue;
      }
    }

    out.push(lines[i]);
    i++;
  }

  return out.join("\n");
}

const CHATGPT_MERMAID_DUMP_RE =
  /^.*#chatgpt-mermaid-(?:\\_|[a-zA-Z0-9_-])+\{font-family:.*$/gm;

/**
 * Converts \[ ... \] and \( ... \) math delimiters (commonly emitted by AI tools)
 * into $$ ... $$ and $ ... $ outside of fenced code blocks and inline code spans,
 * wraps unfenced Mermaid diagrams in ```mermaid fences,
 * and replaces flattened ChatGPT SVG CSS dumps with a helpful callout.
 */
function preprocessMarkdown(raw: string): string {
  const normalized = raw.replace(/\r\n/g, "\n");
  const segments = normalized.split(/(```[\s\S]*?```|~~~[\s\S]*?~~~|`[^`\n]+`)/g);
  return segments
    .map((segment, index) => {
      if (index % 2 === 1) {
        return segment;
      }
      const withCallout = segment
        .replace(
          CHATGPT_MERMAID_DUMP_RE,
          () =>
            "\n> **Diagram could not be rendered:** ChatGPT copied this diagram as flattened SVG CSS (`#chatgpt-mermaid-...`) instead of Mermaid code. In ChatGPT, switch the diagram to **Code** (or ask ChatGPT to output the diagram inside a ```` ```mermaid ```` code block) and paste that code here.\n"
        )
        .replace(
          /\\{1,2}\[([\s\S]*?)\\{1,2}\]/g,
          (_match, expr) => `\n$$\n${expr.trim()}\n$$\n`
        )
        .replace(
          /\\{1,2}\(([\s\S]*?)\\{1,2}\)/g,
          (_match, expr) => `$${expr.trim()}$`
        );
      return wrapUnfencedMermaidBlocks(withCallout);
    })
    .join("");
}

function isLikelyMermaid(code: string): boolean {
  const lines = code.split(/\r?\n/);
  let inFrontmatter = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    if (i === 0 && line === "---") {
      inFrontmatter = true;
      continue;
    }
    if (inFrontmatter) {
      if (line === "---") inFrontmatter = false;
      continue;
    }
    if (line.startsWith("%%")) continue;
    return MERMAID_HEADER_RE.test(line);
  }
  return false;
}

const SAFE_DATA_IMAGE_RE =
  /^data:image\/(?:png|jpe?g|gif|webp|avif);base64,[a-zA-Z0-9+/=]+$/i;

function safeUrlTransform(url: string): string {
  const trimmed = url.trim();
  if (SAFE_DATA_IMAGE_RE.test(trimmed)) {
    return trimmed;
  }
  return defaultUrlTransform(url);
}

function extractTextContent(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(extractTextContent).join("");
  }
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return extractTextContent(node.props.children);
  }
  return "";
}

export default function MarkdownRenderer({
  content,
  className = "",
}: MarkdownRendererProps) {
  const normalizedContent = useMemo(
    () => (content ? preprocessMarkdown(content) : ""),
    [content]
  );

  if (!content || !content.trim()) {
    return (
      <p className="text-slate-400 italic text-xs">No content to preview.</p>
    );
  }

  return (
    <div
      className={`markdown-body max-w-none text-slate-800 leading-relaxed break-words [&_.katex-display]:overflow-x-auto [&_.katex-display]:py-1 ${className}`}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[[rehypeKatex, { strict: false, throwOnError: false }]]}
        urlTransform={safeUrlTransform}
        components={{
          h1: ({ ...props }) => (
            <h1
              className="text-2xl font-bold text-slate-900 tracking-tight mt-6 mb-3 pb-2 border-b border-slate-200 first:mt-0"
              {...props}
            />
          ),
          h2: ({ ...props }) => (
            <h2
              className="text-xl font-bold text-slate-900 tracking-tight mt-5 mb-2.5 pb-1.5 border-b border-slate-100 first:mt-0"
              {...props}
            />
          ),
          h3: ({ ...props }) => (
            <h3
              className="text-lg font-semibold text-slate-800 tracking-tight mt-4 mb-2 first:mt-0"
              {...props}
            />
          ),
          h4: ({ ...props }) => (
            <h4
              className="text-base font-semibold text-slate-800 mt-3 mb-1.5 first:mt-0"
              {...props}
            />
          ),
          h5: ({ ...props }) => (
            <h5
              className="text-sm font-semibold text-slate-700 mt-3 mb-1 first:mt-0"
              {...props}
            />
          ),
          h6: ({ ...props }) => (
            <h6
              className="text-xs font-semibold text-slate-600 uppercase tracking-wider mt-2 mb-1 first:mt-0"
              {...props}
            />
          ),
          p: ({ ...props }) => (
            <p
              className="my-2.5 text-sm leading-relaxed text-slate-700 first:mt-0 last:mb-0"
              {...props}
            />
          ),
          strong: ({ ...props }) => (
            <strong className="font-semibold text-slate-900" {...props} />
          ),
          ul: ({ className: ulClassName, ...props }) => {
            const isTaskList = ulClassName?.includes("contains-task-list");
            return (
              <ul
                className={`my-2.5 space-y-1 text-sm text-slate-700 ${
                  isTaskList ? "list-none pl-1" : "list-disc list-outside pl-5"
                }`}
                {...props}
              />
            );
          },
          ol: ({ ...props }) => (
            <ol
              className="list-decimal list-outside pl-5 my-2.5 space-y-1 text-sm text-slate-700"
              {...props}
            />
          ),
          li: ({ children, className: liClassName, ...props }) => {
            const isTaskItem = liClassName?.includes("task-list-item");
            return (
              <li
                className={`leading-relaxed pl-1 ${
                  isTaskItem ? "flex items-start gap-2" : ""
                }`}
                {...props}
              >
                {children}
              </li>
            );
          },
          blockquote: ({ ...props }) => (
            <blockquote
              className="border-l-4 border-[#2F8CFF] bg-blue-50/50 my-3 pl-4 pr-3 py-2 rounded-r-xl text-slate-700 text-sm italic font-normal"
              {...props}
            />
          ),
          table: ({ ...props }) => (
            <div className="my-5 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-2xs">
              <table
                className="w-full text-left text-xs border-collapse min-w-[500px]"
                {...props}
              />
            </div>
          ),
          thead: ({ ...props }) => (
            <thead
              className="bg-slate-50/90 border-b border-slate-200 text-slate-600 font-semibold uppercase text-[11px] tracking-wider"
              {...props}
            />
          ),
          tbody: ({ ...props }) => (
            <tbody
              className="divide-y divide-slate-100 text-slate-700 text-xs"
              {...props}
            />
          ),
          tr: ({ ...props }) => (
            <tr className="hover:bg-blue-50/30 transition-colors" {...props} />
          ),
          th: ({ ...props }) => (
            <th
              className="px-4 py-3 font-semibold text-slate-800 whitespace-nowrap"
              {...props}
            />
          ),
          td: ({ ...props }) => (
            <td className="px-4 py-3 text-slate-700 align-middle" {...props} />
          ),
          hr: ({ ...props }) => (
            <hr className="my-6 border-t border-slate-200" {...props} />
          ),
          img: ({ src, alt }) => (
            <MarkdownImage
              src={typeof src === "string" ? src : ""}
              alt={alt || ""}
            />
          ),
          a: ({ href, children, ...props }) => {
            const isExternal =
              href && (href.startsWith("http://") || href.startsWith("https://"));
            return (
              <a
                href={href}
                target={isExternal ? "_blank" : undefined}
                rel={isExternal ? "noopener noreferrer" : undefined}
                className="text-[#2F8CFF] hover:text-[#1E7BE6] underline font-medium inline-flex items-center gap-0.5 hover:underline"
                {...props}
              >
                <span>{children}</span>
                {isExternal && (
                  <ExternalLink className="w-3 h-3 inline-block ml-0.5 opacity-70" />
                )}
              </a>
            );
          },
          input: ({ type, checked, ...props }) => {
            if (type === "checkbox") {
              return (
                <input
                  type="checkbox"
                  checked={checked}
                  readOnly
                  className="mt-1 mr-1 rounded border-slate-300 accent-[#2F8CFF] focus:ring-0 focus:outline-none shrink-0"
                  {...props}
                />
              );
            }
            return <input type={type} checked={checked} {...props} />;
          },
          pre: ({ children }) => {
            const childArray = React.Children.toArray(children);
            const firstChild = childArray[0];

            if (
              React.isValidElement<{
                className?: string;
                children?: React.ReactNode;
              }>(firstChild)
            ) {
              const codeClassName = firstChild.props.className || "";
              const match = /language-([^\s]+)/.exec(codeClassName);
              const lang = match ? match[1].toLowerCase() : "";
              const codeString = extractTextContent(firstChild.props.children).replace(
                /\n$/,
                ""
              );

              if (
                lang === "mermaid" ||
                lang === "mmd" ||
                (!lang && isLikelyMermaid(codeString))
              ) {
                return <MermaidDiagram chart={codeString} />;
              }

              return (
                <CodeBlockComponent lang={lang} codeString={codeString}>
                  {firstChild.props.children}
                </CodeBlockComponent>
              );
            }

            return (
              <pre className="my-4 p-4 rounded-xl bg-slate-900 text-slate-100 overflow-x-auto text-[13px] font-mono leading-relaxed">
                {children}
              </pre>
            );
          },
          code: ({ className: codeClassName, children, ...props }) => {
            // Fenced code blocks are rendered by `pre` above
            if (codeClassName?.includes("language-")) {
              return (
                <code className={`font-mono ${codeClassName}`} {...props}>
                  {children}
                </code>
              );
            }

            return (
              <code
                className="px-1.5 py-0.5 mx-0.5 rounded-md bg-slate-100 text-[#1E7BE6] font-mono text-[11px] font-semibold border border-slate-200/80 inline-block align-middle"
                {...props}
              >
                {children}
              </code>
            );
          },
        }}
      >
        {normalizedContent}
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

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(codeString);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard errors in restricted contexts
    }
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
        <pre className="!bg-transparent !p-0 !m-0 font-mono">
          <code className="font-mono">{children}</code>
        </pre>
      </div>
    </div>
  );
}
