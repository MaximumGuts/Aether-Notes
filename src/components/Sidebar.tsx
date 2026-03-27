import React from 'react';
import { 
  FileText, 
  Plus, 
  ChevronRight, 
  ChevronDown, 
  Search, 
  Settings, 
  LogOut, 
  Cloud, 
  CloudOff,
  MoreHorizontal,
  Trash2
} from 'lucide-react';
import { Note } from '../types';
import { cn } from '../lib/utils';
import { motion } from 'motion/react';

interface SidebarProps {
  notes: Note[];
  activeNoteId: string | null;
  onNoteSelect: (id: string) => void;
  onAddNote: (parentId?: string) => void;
  onDeleteNote: (id: string) => void;
  isAuthenticated: boolean;
  onLogin: () => void;
  onLogout: () => void;
  isSyncing: boolean;
}

export default function Sidebar({
  notes,
  activeNoteId,
  onNoteSelect,
  onAddNote,
  onDeleteNote,
  isAuthenticated,
  onLogin,
  onLogout,
  isSyncing
}: SidebarProps) {
  const [expandedIds, setExpandedIds] = React.useState<Set<string>>(new Set());

  const toggleExpand = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const newExpanded = new Set(expandedIds);
    if (newExpanded.has(id)) {
      newExpanded.delete(id);
    } else {
      newExpanded.add(id);
    }
    setExpandedIds(newExpanded);
  };

  const renderNoteItem = (note: Note, depth = 0) => {
    const isActive = activeNoteId === note.id;
    const isExpanded = expandedIds.has(note.id);
    const children = notes.filter(n => n.parentId === note.id);
    const hasChildren = children.length > 0;

    return (
      <div key={note.id} className="group">
        <div
          onClick={() => onNoteSelect(note.id)}
          className={cn(
            "flex items-center gap-2 px-3 py-1.5 rounded-md cursor-pointer transition-all text-sm",
            isActive ? "bg-zinc-100 text-zinc-900 font-medium" : "text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900",
            depth > 0 && "ml-4"
          )}
        >
          <div 
            onClick={(e) => hasChildren && toggleExpand(note.id, e)}
            className="w-4 h-4 flex items-center justify-center hover:bg-zinc-200 rounded"
          >
            {hasChildren ? (
              isExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />
            ) : (
              <div className="w-1 h-1 rounded-full bg-zinc-300" />
            )}
          </div>
          <FileText size={14} className={cn(isActive ? "text-zinc-900" : "text-zinc-400")} />
          <span className="flex-1 truncate">{note.title || 'Untitled'}</span>
          
          <div className="opacity-0 group-hover:opacity-100 flex items-center gap-1">
            <button
              onClick={(e) => { e.stopPropagation(); onAddNote(note.id); }}
              className="p-1 hover:bg-zinc-200 rounded text-zinc-400 hover:text-zinc-900"
            >
              <Plus size={12} />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); onDeleteNote(note.id); }}
              className="p-1 hover:bg-zinc-200 rounded text-zinc-400 hover:text-red-500"
            >
              <Trash2 size={12} />
            </button>
          </div>
        </div>
        
        {isExpanded && hasChildren && (
          <div className="mt-0.5">
            {children.map(child => renderNoteItem(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  const rootNotes = notes.filter(n => !n.parentId);

  return (
    <div className="w-64 lg:w-72 h-full bg-zinc-50 border-r border-zinc-100 flex flex-col">
      <div className="p-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-zinc-900 flex items-center justify-center">
            <span className="text-white text-[10px] font-bold">A</span>
          </div>
          <h1 className="text-sm font-semibold text-zinc-900">Aether Notes</h1>
        </div>
        <div className="flex items-center gap-2">
          {isSyncing && <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 2, ease: "linear" }}><Cloud size={14} className="text-zinc-400" /></motion.div>}
          {!isAuthenticated && <CloudOff size={14} className="text-zinc-300" />}
        </div>
      </div>

      <div className="px-4 mb-4">
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            placeholder="Search notes..."
            className="w-full pl-9 pr-3 py-1.5 bg-white border border-zinc-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-zinc-300 transition-all"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-2 space-y-1">
        <div className="px-2 py-2 text-[10px] font-bold uppercase tracking-widest text-zinc-400">
          Private
        </div>
        {rootNotes.map(note => renderNoteItem(note))}
        
        <button
          onClick={() => onAddNote()}
          className="w-full flex items-center gap-2 px-3 py-1.5 text-sm text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900 rounded-md transition-all mt-2"
        >
          <Plus size={14} />
          <span>New Page</span>
        </button>
      </div>

      <div className="p-4 border-t border-zinc-100 space-y-2">
        {isAuthenticated ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between px-3 py-1">
              <span className="text-[10px] font-medium text-zinc-400 uppercase tracking-wider">Cloud Sync</span>
              <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
            </div>
            <button
              onClick={onLogout}
              className="w-full flex items-center gap-2 px-3 py-2 text-xs text-zinc-500 hover:bg-zinc-100 rounded-lg transition-all"
            >
              <LogOut size={14} />
              <span>Sign Out</span>
            </button>
          </div>
        ) : (
          <div className="px-3 py-3 bg-zinc-100/50 rounded-xl border border-zinc-200/50">
            <p className="text-[10px] text-zinc-400 mb-2 leading-tight">
              Cloud sync is currently disabled. Your notes are saved locally.
            </p>
            <button
              onClick={onLogin}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs bg-white border border-zinc-200 text-zinc-600 hover:bg-zinc-50 rounded-lg transition-all shadow-sm"
            >
              <Cloud size={14} />
              <span>Connect Drive</span>
            </button>
          </div>
        )}
        <div className="flex items-center justify-between px-3 py-1 text-[10px] text-zinc-400">
          <span>Aether v1.0</span>
          <Settings size={12} className="cursor-pointer hover:text-zinc-900" />
        </div>
      </div>
    </div>
  );
}
