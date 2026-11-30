import React, { useState } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';

interface MarkdownRendererProps {
  content: string;
  className?: string;
  onContentChange?: (newContent: string) => void;
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({
  content,
  className = '',
  onContentChange,
}) => {
  if (!content) return null;

  const lines = content.split('\n');
  const elements: React.ReactNode[] = [];
  let inCodeBlock = false;
  let codeBuffer: string[] = [];
  let codeLang = '';

  const handleToggle = (lineIndex: number) => {
    if (!onContentChange) return;
    const newLines = [...lines];
    const targetLine = newLines[lineIndex];
    if (targetLine !== undefined) {
      // Matches "- [ ] foo", "* [x] foo", or "[ ] foo"
      const match = targetLine.match(/^(\s*(?:[-*]\s*)?\[)([ xX])(\]\s*.*)$/);
      if (match) {
        const currentlyChecked = match[2].toLowerCase() === 'x';
        newLines[lineIndex] = `${match[1]}${currentlyChecked ? ' ' : 'x'}${match[3]}`;
        onContentChange(newLines.join('\n'));
      }
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Check code fence start/end
    if (line.trim().startsWith('```')) {
      if (inCodeBlock) {
        // End code block
        const codeText = codeBuffer.join('\n');
        elements.push(
          <CodeBlock key={`code-${i}`} code={codeText} lang={codeLang} />
        );
        codeBuffer = [];
        inCodeBlock = false;
        codeLang = '';
      } else {
        // Start code block
        inCodeBlock = true;
        codeLang = line.trim().slice(3).trim();
      }
      continue;
    }

    if (inCodeBlock) {
      codeBuffer.push(line);
      continue;
    }

    // Headings
    if (line.startsWith('### ')) {
      elements.push(
        <h4 key={`h3-${i}`} className="text-sm font-semibold text-white mt-3 mb-1">
          {renderInline(line.slice(4))}
        </h4>
      );
      continue;
    }
    if (line.startsWith('## ')) {
      elements.push(
        <h3 key={`h2-${i}`} className="text-base font-semibold text-white mt-3.5 mb-1.5">
          {renderInline(line.slice(3))}
        </h3>
      );
      continue;
    }
    if (line.startsWith('# ')) {
      elements.push(
        <h2 key={`h1-${i}`} className="text-lg font-bold text-white mt-4 mb-2">
          {renderInline(line.slice(2))}
        </h2>
      );
      continue;
    }

    // Blockquotes
    if (line.startsWith('> ')) {
      elements.push(
        <blockquote
          key={`quote-${i}`}
          className="border-l-2 border-teal-500/60 bg-teal-950/20 px-3 py-1.5 my-2 rounded-r text-zinc-300 text-xs italic"
        >
          {renderInline(line.slice(2))}
        </blockquote>
      );
      continue;
    }

    // Checklists: - [x], - [ ], * [x], * [ ], [x], [ ]
    const checkMatch = line.match(/^(\s*)(?:[-*]\s*)?\[([ xX])\]\s*(.*)$/);
    if (checkMatch) {
      const isChecked = checkMatch[2].toLowerCase() === 'x';
      const text = checkMatch[3];
      const isInteractive = Boolean(onContentChange);

      elements.push(
        <div
          key={`check-${i}`}
          onClick={isInteractive ? () => handleToggle(i) : undefined}
          className={`group flex items-start gap-2.5 text-xs py-1 px-2 -mx-2 rounded-lg transition-colors select-none ${
            isInteractive ? 'cursor-pointer hover:bg-zinc-800/50 active:bg-zinc-800/80' : ''
          }`}
        >
          <button
            type="button"
            onClick={(e) => {
              if (isInteractive) {
                e.stopPropagation();
                handleToggle(i);
              }
            }}
            disabled={!isInteractive}
            className={`w-4 h-4 mt-0.5 rounded border flex items-center justify-center shrink-0 transition-all ${
              isChecked
                ? 'bg-teal-500 border-teal-500 text-white shadow-sm shadow-teal-500/25'
                : 'bg-zinc-900 border-zinc-700 group-hover:border-teal-500/60'
            } ${isInteractive ? 'cursor-pointer active:scale-90' : 'cursor-default'}`}
          >
            {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
          </button>
          <span
            className={`leading-relaxed select-text transition-all ${
              isChecked ? 'line-through text-zinc-500' : 'text-zinc-200'
            }`}
          >
            {renderInline(text)}
          </span>
        </div>
      );
      continue;
    }

    // Bullet lists
    if (line.match(/^\s*[-*]\s+/)) {
      const text = line.replace(/^\s*[-*]\s+/, '');
      elements.push(
        <li key={`li-${i}`} className="text-xs text-zinc-300 ml-4 list-disc py-0.5">
          {renderInline(text)}
        </li>
      );
      continue;
    }

    // Empty line
    if (!line.trim()) {
      elements.push(<div key={`empty-${i}`} className="h-2" />);
      continue;
    }

    // Normal paragraph
    elements.push(
      <p key={`p-${i}`} className="text-xs text-zinc-300 leading-relaxed my-1">
        {renderInline(line)}
      </p>
    );
  }

  // Handle unclosed code block
  if (inCodeBlock && codeBuffer.length > 0) {
    elements.push(
      <CodeBlock key="code-end" code={codeBuffer.join('\n')} lang={codeLang} />
    );
  }

  return <div className={`space-y-0.5 select-text ${className}`}>{elements}</div>;
};

const CodeBlock: React.FC<{ code: string; lang?: string }> = ({ code, lang }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="relative group my-2 rounded-lg bg-zinc-950 border border-zinc-800 overflow-hidden">
      {lang && (
        <div className="flex items-center justify-between px-3 py-1 bg-zinc-900/80 border-b border-zinc-800/80 text-[10px] font-mono text-zinc-400 uppercase tracking-wider">
          <span>{lang}</span>
          <button
            onClick={handleCopy}
            className="flex items-center gap-1 hover:text-zinc-200 transition-colors py-0.5 px-1.5 rounded"
            title="Скопировать код"
          >
            {copied ? (
              <>
                <Check className="w-3 h-3 text-teal-400" />
                <span className="text-teal-400">Скопировано</span>
              </>
            ) : (
              <>
                <Copy className="w-3 h-3" />
                <span>Копировать</span>
              </>
            )}
          </button>
        </div>
      )}
      {!lang && (
        <button
          onClick={handleCopy}
          className="absolute top-2 right-2 p-1.5 rounded bg-zinc-900/80 text-zinc-400 hover:text-white border border-zinc-800 opacity-0 group-hover:opacity-100 transition-opacity"
          title="Скопировать код"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-teal-400" /> : <Copy className="w-3.5 h-3.5" />}
        </button>
      )}
      <pre className="p-3 text-[11px] font-mono leading-relaxed text-zinc-200 overflow-x-auto">
        <code>{code}</code>
      </pre>
    </div>
  );
};

function renderInline(text: string): React.ReactNode {
  // Parses links [title](url), bold **text**, inline `code`
  const parts: React.ReactNode[] = [];
  let remaining = text;
  let keyIndex = 0;

  while (remaining.length > 0) {
    // 1. Markdown link: [text](url)
    const linkMatch = remaining.match(/\[(.*?)\]\((.*?)\)/);
    // 2. Inline code: `code`
    const codeMatch = remaining.match(/`([^`]+)`/);
    // 3. Bold: **text**
    const boldMatch = remaining.match(/\*\*([^*]+)\*\*/);

    let matchType: 'link' | 'code' | 'bold' | null = null;
    let earliestIndex = remaining.length;
    let matchObj: RegExpMatchArray | null = null;

    if (linkMatch && linkMatch.index !== undefined && linkMatch.index < earliestIndex) {
      earliestIndex = linkMatch.index;
      matchType = 'link';
      matchObj = linkMatch;
    }
    if (codeMatch && codeMatch.index !== undefined && codeMatch.index < earliestIndex) {
      earliestIndex = codeMatch.index;
      matchType = 'code';
      matchObj = codeMatch;
    }
    if (boldMatch && boldMatch.index !== undefined && boldMatch.index < earliestIndex) {
      earliestIndex = boldMatch.index;
      matchType = 'bold';
      matchObj = boldMatch;
    }

    if (!matchType || !matchObj || earliestIndex === remaining.length) {
      parts.push(remaining);
      break;
    }

    if (earliestIndex > 0) {
      parts.push(remaining.substring(0, earliestIndex));
    }

    if (matchType === 'link') {
      const linkText = matchObj[1];
      const linkUrl = matchObj[2];
      parts.push(
        <a
          key={`inline-link-${keyIndex++}`}
          href={linkUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-0.5 text-teal-400 hover:text-teal-300 underline underline-offset-2 transition-colors"
        >
          {linkText}
          <ExternalLink className="w-2.5 h-2.5 inline" />
        </a>
      );
      remaining = remaining.substring(earliestIndex + matchObj[0].length);
    } else if (matchType === 'code') {
      parts.push(
        <code
          key={`inline-code-${keyIndex++}`}
          className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-teal-300 font-mono text-[11px]"
        >
          {matchObj[1]}
        </code>
      );
      remaining = remaining.substring(earliestIndex + matchObj[0].length);
    } else if (matchType === 'bold') {
      parts.push(
        <strong key={`inline-bold-${keyIndex++}`} className="font-semibold text-white">
          {matchObj[1]}
        </strong>
      );
      remaining = remaining.substring(earliestIndex + matchObj[0].length);
    }
  }

  return <>{parts}</>;
}
