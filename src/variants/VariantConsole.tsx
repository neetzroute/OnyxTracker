import React, { useState, useMemo } from 'react';
import {
  Terminal,
  Play,
  CheckCircle,
  Eye,
  AlertTriangle,
  Flame,
  Search,
  Plus,
  Trash2,
  Check,
  RotateCcw,
  ExternalLink,
  Copy,
  CheckSquare,
  Send,
  MessageSquare,
  Sliders,
  LogOut,
  ChevronRight,
  GitCommit,
  Layers,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTasks } from '../context/TaskContext';
import { Task, TaskPriority, TaskStatus } from '../types';
import { MarkdownRenderer } from '../components/MarkdownRenderer';
import { formatRelativeTime } from '../utils/date';

export const VariantConsole: React.FC = () => {
  const { currentUser, logout } = useAuth();
  const {
    tasks,
    filteredTasks,
    filter,
    setFilter,
    updateTask,
    deleteTask,
    claimTask,
    approveDone,
    reopenTask,
    addComment,
    changeTaskStatus,
    setIsCreateModalOpen,
    setCompleteModalTaskId,
    setIsAuthModalOpen,
  } = useTasks();

  const [activeTab, setActiveTab] = useState<'all' | 'my' | 'urgent' | 'review'>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [consoleTab, setConsoleTab] = useState<'desc' | 'log' | 'quick'>('desc');
  const [quickInput, setQuickInput] = useState('');
  const [copiedUrl, setCopiedUrl] = useState(false);

  const selectedTask = useMemo(() => {
    return tasks.find((t) => t.id === selectedId) || null;
  }, [tasks, selectedId]);

  const displayedTasks = useMemo(() => {
    return filteredTasks.filter((t) => {
      if (activeTab === 'my') {
        return t.assignee_name?.toLowerCase() === currentUser?.nickname.toLowerCase();
      }
      if (activeTab === 'urgent') {
        return t.priority === 'urgent' || t.priority === 'high';
      }
      if (activeTab === 'review') {
        return t.status === 'review';
      }
      return t.status !== 'done';
    });
  }, [filteredTasks, activeTab, currentUser]);

  const handleSendComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTask || !quickInput.trim()) return;
    await addComment(selectedTask.id, quickInput.trim());
    setQuickInput('');
  };

  const handleCopy = (url: string) => {
    navigator.clipboard.writeText(url);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  return (
    <div className="h-screen w-full bg-[#0a0c10] text-zinc-300 font-mono text-xs flex flex-col overflow-hidden select-none">
      {/* ============================================================== */}
      {/* 1. TOP TABBED DEV BAR (VS Code / Terminal style)               */}
      {/* ============================================================== */}
      <header className="h-10 bg-[#0d1117] border-b border-[#21262d] flex items-center justify-between px-3 shrink-0">
        <div className="flex items-center h-full gap-1 overflow-x-auto">
          {/* Brand */}
          <div className="flex items-center gap-2 px-2 text-teal-400 font-bold tracking-wider mr-2">
            <Terminal className="w-4 h-4" />
            <span className="text-[11px] uppercase">ONYX_DEV_CONSOLE v2</span>
          </div>

          {/* IDE Style Tabs */}
          <button
            onClick={() => setActiveTab('all')}
            className={`h-full px-3.5 flex items-center gap-1.5 border-r border-[#21262d] transition-colors ${
              activeTab === 'all'
                ? 'bg-[#161b22] text-teal-400 border-t-2 border-t-teal-400 font-semibold'
                : 'text-zinc-500 hover:text-zinc-300 hover:bg-[#161b22]/50'
            }`}
          >
            <span>[&gt;_ ALL]</span>
            <span className="text-[10px] text-zinc-600 font-bold">
              ({tasks.filter((t) => t.status !== 'done').length})
            </span>
          </button>

          <button
            onClick={() => setActiveTab('my')}
            className={`h-full px-3.5 flex items-center gap-1.5 border-r border-[#21262d] transition-colors ${
              activeTab === 'my'
                ? 'bg-[#161b22] text-teal-400 border-t-2 border-t-teal-400 font-semibold'
                : 'text-zinc-500 hover:text-zinc-300 hover:bg-[#161b22]/50'
            }`}
          >
            <span>[@ MY_WORK]</span>
          </button>

          <button
            onClick={() => setActiveTab('urgent')}
            className={`h-full px-3.5 flex items-center gap-1.5 border-r border-[#21262d] transition-colors ${
              activeTab === 'urgent'
                ? 'bg-[#161b22] text-rose-400 border-t-2 border-t-rose-400 font-semibold'
                : 'text-zinc-500 hover:text-zinc-300 hover:bg-[#161b22]/50'
            }`}
          >
            <span>[⚡ URGENT]</span>
          </button>

          <button
            onClick={() => setActiveTab('review')}
            className={`h-full px-3.5 flex items-center gap-1.5 border-r border-[#21262d] transition-colors ${
              activeTab === 'review'
                ? 'bg-[#161b22] text-amber-400 border-t-2 border-t-amber-400 font-semibold'
                : 'text-zinc-500 hover:text-zinc-300 hover:bg-[#161b22]/50'
            }`}
          >
            <span>[🔍 REVIEW]</span>
          </button>

          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="h-full px-3 flex items-center gap-1 text-teal-400 hover:text-teal-300 hover:bg-teal-500/10 font-bold text-[11px] transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>[+ NEW_TASK]</span>
          </button>
        </div>

        {/* Right side search & user */}
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-600 absolute left-2 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="grep query..."
              value={filter.search}
              onChange={(e) => setFilter((p) => ({ ...p, search: e.target.value }))}
              className="bg-[#161b22] border border-[#30363d] rounded px-2 pl-7 py-0.5 text-[11px] text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-teal-500 w-44"
            />
          </div>

          {currentUser && (
            <button
              onClick={() => setIsAuthModalOpen(true)}
              className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#161b22] border border-[#30363d] text-zinc-300 text-[11px] hover:border-zinc-500"
            >
              <span className="w-2 h-2 rounded-full bg-teal-400"></span>
              <span>@{currentUser.nickname}</span>
            </button>
          )}
        </div>
      </header>

      {/* ============================================================== */}
      {/* 2. SPLIT WORKSPACE: TOP MATRIX TABLE + BOTTOM TASK CONSOLE      */}
      {/* ============================================================== */}
      <div className="flex-1 flex flex-col min-h-0">
        {/* Table Data Grid */}
        <div className="flex-1 overflow-y-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-[#161b22] text-zinc-500 text-[11px] uppercase tracking-wider sticky top-0 border-b border-[#21262d]">
              <tr>
                <th className="py-2 px-3 w-12">#</th>
                <th className="py-2 px-3 w-32">STATUS</th>
                <th className="py-2 px-3">TITLE / DESCRIPTION</th>
                <th className="py-2 px-3 w-28">PRIORITY</th>
                <th className="py-2 px-3 w-36">ASSIGNEE</th>
                <th className="py-2 px-3 w-28 text-right">UPDATED</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#21262d]/60 text-xs">
              {displayedTasks.map((t) => {
                const isSelected = selectedId === t.id;
                const checklistMatches = t.description ? t.description.match(/^(\s*)(?:[-*]\s*)?\[([ xX])\]/gm) || [] : [];
                const checklistTotal = checklistMatches.length;
                const checklistDone = t.description ? (t.description.match(/^(\s*)(?:[-*]\s*)?\[[xX]\]/gm) || []).length : 0;

                return (
                  <tr
                    key={t.id}
                    onClick={() => setSelectedId(t.id)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-[#161b22] text-white font-semibold'
                        : 'hover:bg-[#161b22]/40 text-zinc-300'
                    }`}
                  >
                    <td className="py-2.5 px-3 text-teal-400 font-bold">{t.id}</td>
                    <td className="py-2.5 px-3">
                      {t.status === 'todo' && <span className="text-zinc-400 font-mono">[TODO]</span>}
                      {t.status === 'in_progress' && <span className="text-teal-400 font-mono animate-pulse">[PROGRESS]</span>}
                      {t.status === 'review' && <span className="text-amber-400 font-mono">[REVIEW]</span>}
                      {t.status === 'done' && <span className="text-emerald-400 font-mono">[DONE]</span>}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-2">
                        <span className="truncate">{t.title}</span>
                        {checklistTotal > 0 && (
                          <span className="text-[10px] text-teal-400 px-1 rounded bg-teal-500/10 border border-teal-500/20">
                            {checklistDone}/{checklistTotal}
                          </span>
                        )}
                        {t.tags.map((tag) => (
                          <span key={tag} className="text-[10px] text-zinc-500 px-1 rounded bg-[#21262d]">
                            #{tag}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-2.5 px-3">
                      {t.priority === 'urgent' && <span className="text-rose-400 font-bold">! URGENT</span>}
                      {t.priority === 'high' && <span className="text-amber-400 font-semibold">HIGH</span>}
                      {t.priority === 'medium' && <span className="text-teal-400">NORMAL</span>}
                      {t.priority === 'low' && <span className="text-zinc-500">LOW</span>}
                    </td>
                    <td className="py-2.5 px-3 text-zinc-400 truncate">
                      {t.assignee_name ? `@${t.assignee_name}` : 'null'}
                    </td>
                    <td className="py-2.5 px-3 text-right text-zinc-500 text-[11px]">
                      {formatRelativeTime(t.updated_at)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Bottom Drawer Console (Active Task Details) */}
        {selectedTask ? (
          <div className="h-72 border-t-2 border-[#21262d] bg-[#0d1117] flex flex-col shrink-0 animate-slide-up">
            {/* Console Tabs */}
            <div className="h-8 bg-[#161b22] border-b border-[#21262d] px-3 flex items-center justify-between text-[11px]">
              <div className="flex items-center gap-2">
                <span className="text-teal-400 font-bold">{selectedTask.id}:</span>
                <button
                  onClick={() => setConsoleTab('desc')}
                  className={`px-2 py-0.5 rounded transition-colors ${
                    consoleTab === 'desc' ? 'bg-[#21262d] text-white font-bold' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  README.md
                </button>
                <button
                  onClick={() => setConsoleTab('log')}
                  className={`px-2 py-0.5 rounded transition-colors ${
                    consoleTab === 'log' ? 'bg-[#21262d] text-white font-bold' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  ACTIVITY.LOG ({selectedTask.activity.length})
                </button>
              </div>

              {/* Status Action Buttons */}
              <div className="flex items-center gap-2">
                {selectedTask.status === 'todo' && (
                  <button
                    onClick={() => claimTask(selectedTask.id)}
                    className="px-2 py-0.5 rounded bg-teal-500/20 text-teal-300 border border-teal-500/40 hover:bg-teal-500/30 text-[10px] font-bold"
                  >
                    EXECUTE (CLAIM)
                  </button>
                )}
                {selectedTask.status === 'in_progress' && (
                  <button
                    onClick={() => setCompleteModalTaskId(selectedTask.id)}
                    className="px-2 py-0.5 rounded bg-teal-500 text-black font-bold text-[10px] hover:bg-teal-400"
                  >
                    FINISH (ATTACH RELEASE)
                  </button>
                )}
                {selectedTask.status === 'review' && (
                  <>
                    <button
                      onClick={() => reopenTask(selectedTask.id)}
                      className="px-2 py-0.5 rounded bg-zinc-800 text-amber-300 border border-amber-500/40 hover:bg-zinc-700 text-[10px]"
                    >
                      REOPEN
                    </button>
                    <button
                      onClick={() => approveDone(selectedTask.id)}
                      className="px-2 py-0.5 rounded bg-teal-500 text-black font-bold text-[10px]"
                    >
                      APPROVE_MERGE
                    </button>
                  </>
                )}
                <button
                  onClick={() => setSelectedId(null)}
                  className="text-zinc-500 hover:text-white px-1.5 py-0.5"
                  title="Minimize"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Console Tab Content */}
            <div className="flex-1 overflow-y-auto p-4 text-xs">
              {consoleTab === 'desc' ? (
                <div className="space-y-3">
                  {selectedTask.release_url && (
                    <div className="p-2 bg-[#161b22] border border-[#30363d] rounded flex items-center justify-between">
                      <span className="text-teal-400 font-mono truncate">
                        RELEASE: {selectedTask.release_url}
                      </span>
                      <a
                        href={selectedTask.release_url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-teal-300 underline"
                      >
                        OPEN_EXTERNAL
                      </a>
                    </div>
                  )}
                  <MarkdownRenderer
                    content={selectedTask.description}
                    onContentChange={(newDesc) => updateTask(selectedTask.id, { description: newDesc })}
                  />
                </div>
              ) : (
                <div className="space-y-2">
                  {selectedTask.activity.map((act) => (
                    <div key={act.id} className="text-[11px] text-zinc-400 font-mono">
                      <span className="text-zinc-600 mr-2">[{formatRelativeTime(act.created_at)}]</span>
                      <span className="text-teal-400 mr-1.5">&lt;{act.author_name}&gt;</span>
                      <span className="text-zinc-200">{act.content}</span>
                    </div>
                  ))}
                  <form onSubmit={handleSendComment} className="pt-2 flex gap-2">
                    <input
                      type="text"
                      placeholder="Append log comment..."
                      value={quickInput}
                      onChange={(e) => setQuickInput(e.target.value)}
                      className="flex-1 bg-[#161b22] border border-[#30363d] rounded px-3 py-1 text-xs text-white focus:outline-none focus:border-teal-500"
                    />
                    <button
                      type="submit"
                      disabled={!quickInput.trim()}
                      className="px-3 py-1 rounded bg-teal-500 text-black font-bold text-xs hover:bg-teal-400"
                    >
                      COMMIT
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>
        ) : null}
      </div>

      {/* ============================================================== */}
      {/* 3. BOTTOM TMUX STATUS BAR                                      */}
      {/* ============================================================== */}
      <footer className="h-6 bg-[#161b22] border-t border-[#21262d] px-3 flex items-center justify-between text-[11px] text-zinc-500 shrink-0 font-mono">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5 text-teal-400">
            <span className="w-1.5 h-1.5 rounded-full bg-teal-400"></span>
            SYNC: OK (SUPABASE)
          </span>
          <span>TASKS: {tasks.length} TOTAL</span>
          <span className="text-zinc-400">HOTKEYS: [C] CREATE TASK</span>
        </div>
        <div className="flex items-center gap-3">
          <span>BRANCH: MAIN</span>
          <span>UTF-8</span>
        </div>
      </footer>
    </div>
  );
};
