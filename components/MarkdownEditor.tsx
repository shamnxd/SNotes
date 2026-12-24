"use client";

import React, { useRef, useState } from "react";
import {
  Bold,
  Italic,
  Strikethrough,
  Heading1,
  Heading2,
  Heading3,
  Code,
  FileCode,
  Quote,
  List,
  ListOrdered,
  CheckSquare,
  Table,
  Link2,
  ImagePlus,
  Minus,
  Eye,
  Edit3,
  UploadCloud,
  GitBranch,
  X,
  AlertTriangle,
} from "lucide-react";
import MarkdownRenderer from "./MarkdownRenderer";

interface MarkdownEditorProps {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  readOnly?: boolean;
  minHeight?: string;
}

export default function MarkdownEditor({
  value,
  onChange,
  placeholder = "Type or paste your markdown note, documentation, or code here...",
  readOnly = false,
  minHeight = "min-h-[380px]",
}: MarkdownEditorProps) {
  const [viewMode, setViewMode] = useState<"edit" | "preview">(
    readOnly ? "preview" : "edit"
  );
  const [showImagePopover, setShowImagePopover] = useState(false);
  const [imageUrl, setImageUrl] = useState("");
  const [imageAlt, setImageAlt] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const insertFormatting = (before: string, after: string = "", defaultText: string = "") => {
    if (readOnly) return;
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = value.substring(start, end) || defaultText;

    const newContent =
      value.substring(0, start) +
      before +
      selectedText +
      after +
      value.substring(end);

    onChange(newContent);

    // Reposition cursor
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(
        start + before.length,
        start + before.length + selectedText.length
      );
    }, 0);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (readOnly) return;

    // Support Tab key indentation
    if (e.key === "Tab") {
      e.preventDefault();
      insertFormatting("  ", "");
      return;
    }

    // Ctrl+B / Cmd+B for Bold
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
      e.preventDefault();
      insertFormatting("**", "**", "bold text");
      return;
    }

    // Ctrl+I / Cmd+I for Italic
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "i") {
      e.preventDefault();
      insertFormatting("*", "*", "italic text");
      return;
    }
  };

  const openImageInserter = () => {
    if (readOnly) return;
    const textarea = textareaRef.current;
    if (textarea) {
      const selected = value.substring(
        textarea.selectionStart,
        textarea.selectionEnd
      );
      if (selected) {
        setImageAlt(selected);
      }
    }
    setShowImagePopover((prev) => !prev);
  };

  const handleInsertImage = () => {
    const trimmedUrl = imageUrl.trim();
    if (!trimmedUrl) return;
    const safeAlt = imageAlt.trim() || "image";
    const snippet = `![${safeAlt}](${trimmedUrl})`;
    const textarea = textareaRef.current;

    if (textarea && viewMode === "edit") {
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const newContent = value.substring(0, start) + snippet + value.substring(end);
      onChange(newContent);
      setTimeout(() => {
        textarea.focus();
        const cursor = start + snippet.length;
        textarea.setSelectionRange(cursor, cursor);
      }, 0);
    } else {
      onChange(value ? `${value}\n${snippet}` : snippet);
    }

    setImageUrl("");
    setImageAlt("");
    setShowImagePopover(false);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const fileContent = event.target?.result;
      if (typeof fileContent === "string") {
        onChange(fileContent);
      }
    };
    reader.readAsText(file);
    // Reset file input value so same file can be chosen again
    e.target.value = "";
  };

  const wordCount = value.trim() ? value.trim().split(/\s+/).length : 0;
  const charCount = value.length;
  const hasFlattenedChatGptMermaid = /#chatgpt-mermaid-(?:\\_|[a-zA-Z0-9_-])+\{/.test(
    value
  );

  return (
    <div className="w-full border border-zinc-200 rounded-2xl bg-white shadow-2xs overflow-hidden focus-within:border-[#2F8CFF] focus-within:ring-1 focus-within:ring-[#2F8CFF] transition-all">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-slate-50/80 border-b border-zinc-200 text-zinc-600 select-none">
        {/* Formatting Actions (Only visible in edit / split mode and if not readonly) */}
        {!readOnly && (
          <div className="flex flex-wrap items-center gap-0.5">
            <button
              type="button"
              onClick={() => insertFormatting("**", "**", "bold text")}
              className="p-1.5 rounded-lg hover:bg-zinc-200/70 hover:text-zinc-900 transition-colors text-zinc-600 cursor-pointer"
              title="Bold (Ctrl+B)"
            >
              <Bold className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => insertFormatting("*", "*", "italic text")}
              className="p-1.5 rounded-lg hover:bg-zinc-200/70 hover:text-zinc-900 transition-colors text-zinc-600 cursor-pointer"
              title="Italic (Ctrl+I)"
            >
              <Italic className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => insertFormatting("~~", "~~", "strikethrough text")}
              className="p-1.5 rounded-lg hover:bg-zinc-200/70 hover:text-zinc-900 transition-colors text-zinc-600 cursor-pointer"
              title="Strikethrough"
            >
              <Strikethrough className="w-3.5 h-3.5" />
            </button>

            <span className="w-px h-4 bg-zinc-300 mx-1" />

            <button
              type="button"
              onClick={() => insertFormatting("# ", "", "Heading 1")}
              className="p-1.5 rounded-lg hover:bg-zinc-200/70 hover:text-zinc-900 transition-colors text-zinc-600 cursor-pointer"
              title="Heading 1"
            >
              <Heading1 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => insertFormatting("## ", "", "Heading 2")}
              className="p-1.5 rounded-lg hover:bg-zinc-200/70 hover:text-zinc-900 transition-colors text-zinc-600 cursor-pointer"
              title="Heading 2"
            >
              <Heading2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => insertFormatting("### ", "", "Heading 3")}
              className="p-1.5 rounded-lg hover:bg-zinc-200/70 hover:text-zinc-900 transition-colors text-zinc-600 cursor-pointer"
              title="Heading 3"
            >
              <Heading3 className="w-3.5 h-3.5" />
            </button>

            <span className="w-px h-4 bg-zinc-300 mx-1" />

            <button
              type="button"
              onClick={() => insertFormatting("- ", "", "List item")}
              className="p-1.5 rounded-lg hover:bg-zinc-200/70 hover:text-zinc-900 transition-colors text-zinc-600 cursor-pointer"
              title="Bullet List"
            >
              <List className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => insertFormatting("1. ", "", "Ordered item")}
              className="p-1.5 rounded-lg hover:bg-zinc-200/70 hover:text-zinc-900 transition-colors text-zinc-600 cursor-pointer"
              title="Numbered List"
            >
              <ListOrdered className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => insertFormatting("- [ ] ", "", "Checklist task")}
              className="p-1.5 rounded-lg hover:bg-zinc-200/70 hover:text-zinc-900 transition-colors text-zinc-600 cursor-pointer"
              title="Task List"
            >
              <CheckSquare className="w-3.5 h-3.5" />
            </button>

            <span className="w-px h-4 bg-zinc-300 mx-1" />

            <button
              type="button"
              onClick={() => insertFormatting("`", "`", "code")}
              className="p-1.5 rounded-lg hover:bg-zinc-200/70 hover:text-zinc-900 transition-colors text-zinc-600 cursor-pointer"
              title="Inline Code"
            >
              <Code className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                insertFormatting("```typescript\n", "\n```\n", "// Code block")
              }
              className="p-1.5 rounded-lg hover:bg-zinc-200/70 hover:text-zinc-900 transition-colors text-zinc-600 cursor-pointer"
              title="Code Block"
            >
              <FileCode className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                insertFormatting(
                  "```mermaid\n",
                  "\n```\n",
                  "flowchart TD\n  A[Start] --> B[End]"
                )
              }
              className="p-1.5 rounded-lg hover:bg-zinc-200/70 hover:text-zinc-900 transition-colors text-zinc-600 cursor-pointer"
              title="Mermaid Diagram / Graph"
            >
              <GitBranch className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => insertFormatting("> ", "", "Quote text")}
              className="p-1.5 rounded-lg hover:bg-zinc-200/70 hover:text-zinc-900 transition-colors text-zinc-600 cursor-pointer"
              title="Blockquote"
            >
              <Quote className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                insertFormatting(
                  "\n| Column 1 | Column 2 |\n| :--- | :--- |\n| Item 1 | Value 1 |\n| Item 2 | Value 2 |\n",
                  ""
                )
              }
              className="p-1.5 rounded-lg hover:bg-zinc-200/70 hover:text-zinc-900 transition-colors text-zinc-600 cursor-pointer"
              title="Table"
            >
              <Table className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => insertFormatting("[", "](https://example.com)", "Link Title")}
              className="p-1.5 rounded-lg hover:bg-zinc-200/70 hover:text-zinc-900 transition-colors text-zinc-600 cursor-pointer"
              title="Add Link"
            >
              <Link2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={openImageInserter}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                showImagePopover
                  ? "bg-blue-50 text-[#2F8CFF]"
                  : "hover:bg-zinc-200/70 hover:text-zinc-900 text-zinc-600"
              }`}
              title="Insert Image Link"
            >
              <ImagePlus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => insertFormatting("\n---\n", "")}
              className="p-1.5 rounded-lg hover:bg-zinc-200/70 hover:text-zinc-900 transition-colors text-zinc-600 cursor-pointer"
              title="Horizontal Rule"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>

            <span className="w-px h-4 bg-zinc-300 mx-1" />

            {/* Upload .md File */}
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              accept=".md,.markdown,.txt"
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="p-1.5 rounded-lg hover:bg-blue-50 text-zinc-600 hover:text-[#2F8CFF] transition-colors cursor-pointer flex items-center gap-1 text-xs"
              title="Import / Upload .md file"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              <span className="hidden sm:inline text-[11px] font-medium">Import .md</span>
            </button>
          </div>
        )}

        {/* View Mode Toggle Buttons */}
        <div className="flex items-center gap-1 bg-zinc-200/60 p-0.5 rounded-xl ml-auto">
          <button
            type="button"
            onClick={() => setViewMode("edit")}
            className={`flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
              viewMode === "edit"
                ? "bg-white text-zinc-900 shadow-2xs font-semibold"
                : "text-zinc-600 hover:text-zinc-900"
            }`}
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Write</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("preview")}
            className={`flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
              viewMode === "preview"
                ? "bg-white text-zinc-900 shadow-2xs font-semibold"
                : "text-zinc-600 hover:text-zinc-900"
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Preview</span>
          </button>
        </div>
      </div>

      {/* Editor / Preview Content Area */}
      {hasFlattenedChatGptMermaid && (
        <div className="px-3.5 py-2.5 bg-amber-50 border-b border-amber-200 flex items-start gap-2 text-xs text-amber-800">
          <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <span className="font-semibold">Flattened ChatGPT diagram detected:</span>{" "}
            ChatGPT&apos;s Copy button exported rendered SVG CSS (
            <code className="font-mono text-[11px]">#chatgpt-mermaid-...</code>) instead of Mermaid source.
            To render the chart, click <span className="font-medium">Code</span> on the diagram in ChatGPT (or ask ChatGPT for a{" "}
            <code className="font-mono text-[11px]">```mermaid</code> code block) and replace that block.
          </p>
        </div>
      )}

      {!readOnly && showImagePopover && (
        <div className="px-3 py-2.5 bg-blue-50/50 border-b border-zinc-200 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <input
            type="url"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleInsertImage();
              } else if (e.key === "Escape") {
                setShowImagePopover(false);
              }
            }}
            placeholder="Paste image URL (https://...)"
            autoFocus
            className="flex-1 px-3 py-1.5 bg-white border border-zinc-200 rounded-xl text-xs text-zinc-800 placeholder-zinc-400 outline-none focus:border-[#2F8CFF]"
          />
          <input
            type="text"
            value={imageAlt}
            onChange={(e) => setImageAlt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleInsertImage();
              } else if (e.key === "Escape") {
                setShowImagePopover(false);
              }
            }}
            placeholder="Alt text / caption (optional)"
            className="sm:w-44 px-3 py-1.5 bg-white border border-zinc-200 rounded-xl text-xs text-zinc-800 placeholder-zinc-400 outline-none focus:border-[#2F8CFF]"
          />
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleInsertImage}
              disabled={!imageUrl.trim()}
              className="px-3 py-1.5 bg-[#2F8CFF] hover:bg-[#1E7BE6] disabled:opacity-40 text-white text-xs font-medium rounded-xl transition-colors cursor-pointer"
            >
              Insert Image
            </button>
            <button
              type="button"
              onClick={() => setShowImagePopover(false)}
              className="p-1.5 text-zinc-500 hover:text-zinc-800 hover:bg-zinc-200/60 rounded-lg transition-colors cursor-pointer"
              title="Close"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      <div className={`w-full ${minHeight} relative`}>
        {/* Write Pane */}
        {viewMode === "edit" ? (
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            readOnly={readOnly}
            className={`w-full h-full min-h-[380px] p-4 text-xs md:text-sm font-mono text-zinc-800 placeholder-zinc-400 outline-none resize-y leading-relaxed bg-slate-50/30 focus:bg-white transition-colors ${
              readOnly ? "bg-zinc-50 text-zinc-500 cursor-not-allowed" : ""
            }`}
          />
        ) : (
          /* Preview Pane */
          <div className="w-full p-6 min-h-[380px] bg-white overflow-y-auto max-h-[600px]">
            <MarkdownRenderer content={value} />
          </div>
        )}
      </div>

      {/* Status Bar */}
      <div className="flex items-center justify-between px-4 py-1.5 bg-slate-50/90 border-t border-zinc-100 text-[11px] text-zinc-500 font-medium">
        <div className="flex items-center gap-3">
          <span>{wordCount} words</span>
          <span>•</span>
          <span>{charCount} characters</span>
        </div>
        <div className="hidden sm:block text-zinc-400">
          Tip: Supports GFM tables, images, math formulas, and Mermaid charts
        </div>
      </div>
    </div>
  );
}
