import React, { useState } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content, className = '' }) => {
  if (!content) return null;

  // Split into blocks by double newlines or code fences
  const lines = content.split('\n');
  const elements: React.ReactNode[] = [];
  let inCodeBlock = false;
  let codeBuffer: string[] = [];
  let codeLang = '';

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
        <h4 key={`h3-${i}`} className="text-sm font-semibold text-onyx-100 mt-3 mb-1">
          {renderInline(line.slice(4))}
        </h4>
      );
      continue;
    }
    if (line.startsWith('## ')) {
      elements.push(
        <h3 key={`h2-${i}`} className="text-base font-semibold text-onyx-100 mt-3.5 mb-1.5">
          {renderInline(line.slice(3))}
        </h3>
      );
      continue;
    }
    if (line.startsWith('# ')) {
      elements.push(
        <h2 key={`h1-${i}`} className="text-lg font-bold text-onyx-100 mt-4 mb-2">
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
          className="border-l-2 border-indigo-500/60 bg-indigo-950/20 px-3 py-1.5 my-2 rounded-r text-onyx-300 text-xs italic"
        >
          {renderInline(line.slice(2))}
        </blockquote>
      );
      continue;
    }

    // Checklists: - [x] or - [ ]
    const checkMatch = line.match(/^(\s*)-\s*\[([ xX])\]\s*(.*)$/);
    if (checkMatch) {
      const isChecked = checkMatch[2].toLowerCase() === 'x';
      const text = checkMatch[3];
      elements.push(
        <div key={`check-${i}`} className="flex items-center gap-2 text-xs py-0.5 text-onyx-300">
          <input
            type="checkbox"
            checked={isChecked}
            readOnly
            className="w-3.5 h-3.5 rounded bg-onyx-900 border-onyx-700 text-indigo-500 focus:ring-0 cursor-default"
          />
          <span className={isChecked ? 'line-through text-onyx-500' : ''}>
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
        <li key={`li-${i}`} className="text-xs text-onyx-300 ml-4 list-disc py-0.5">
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
      <p key={`p-${i}`} className="text-xs text-onyx-300 leading-relaxed my-1">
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
    <div className="relative group my-2 rounded-lg bg-onyx-950 border border-onyx-800 overflow-hidden">
      {lang && (
        <div className="flex items-center justify-between px-3 py-1 bg-onyx-900/80 border-b border-onyx-800/80 text-[10px] font-mono text-onyx-400 uppercase tracking-wider">
          <span>{lang}</span>
          <button
            onClick={handleCopy}
            className="flex items-center gap-1 hover:text-onyx-200 transition-colors py-0.5 px-1.5 rounded"
            title="Скопировать код"
          >
            {copied ? (
              <>
                <Check className="w-3 h-3 text-emerald-400" />
                <span className="text-emerald-400">Скопировано</span>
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
          className="absolute top-2 right-2 p-1.5 rounded bg-onyx-900/80 text-onyx-400 hover:text-white border border-onyx-800 opacity-0 group-hover:opacity-100 transition-opacity"
          title="Скопировать код"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
        </button>
      )}
      <pre className="p-3 text-[11px] font-mono leading-relaxed text-onyx-200 overflow-x-auto">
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
          className="inline-flex items-center gap-0.5 text-indigo-400 hover:text-indigo-300 underline underline-offset-2 transition-colors"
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
          className="px-1.5 py-0.5 rounded bg-onyx-900 border border-onyx-800 text-indigo-300 font-mono text-[11px]"
        >
          {matchObj[1]}
        </code>
      );
      remaining = remaining.substring(earliestIndex + matchObj[0].length);
    } else if (matchType === 'bold') {
      parts.push(
        <strong key={`inline-bold-${keyIndex++}`} className="font-semibold text-onyx-100">
          {matchObj[1]}
        </strong>
      );
      remaining = remaining.substring(earliestIndex + matchObj[0].length);
    }
  }

  return <>{parts}</>;
}
