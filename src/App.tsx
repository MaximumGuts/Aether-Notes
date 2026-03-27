import React, { useState, useEffect, useCallback } from 'react';
import Sidebar from './components/Sidebar';
import Editor from './components/Editor';
import GeminiChat from './components/GeminiChat';
import { Note } from './types';
import { Toaster, toast } from 'sonner';
import { motion, AnimatePresence } from 'motion/react';
import { Maximize2, Minimize2, Sparkles, Menu, Cloud, FileText } from 'lucide-react';
import { cn } from './lib/utils';

import { InlineMath } from 'react-katex';
import 'katex/dist/katex.min.css';

const STORAGE_KEY = 'aether_notes_local';

export default function App() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // Load initial data
  useEffect(() => {
    const localData = localStorage.getItem(STORAGE_KEY);
    if (localData) {
      const parsed = JSON.parse(localData);
      setNotes(parsed);
      if (parsed.length > 0) setActiveNoteId(parsed[0].id);
    } else {
      // Create a welcome note
      const welcomeNote: Note = {
        id: crypto.randomUUID(),
        title: 'Welcome to Aether Notes',
        content: {
          type: 'doc',
          content: [
            { type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: 'Welcome to Aether Notes' }] },
            { type: 'paragraph', content: [{ type: 'text', text: 'This is a minimalist, Notion-inspired notes app with Google Drive sync and Gemini AI integration.' }] },
            { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Features' }] },
            {
              type: 'taskList',
              content: [
                { type: 'taskItem', attrs: { checked: true }, content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Rich text editing with Tiptap' }] }] },
                { type: 'taskItem', attrs: { checked: true }, content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Google Drive synchronization' }] }] },
                { type: 'taskItem', attrs: { checked: true }, content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Gemini AI assistant with LaTeX support' }] }] },
                { type: 'taskItem', attrs: { checked: false }, content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Sub-pages and hierarchical structure' }] }] },
              ]
            }
          ]
        },
        parentId: null,
        updatedAt: new Date().toISOString()
      };
      setNotes([welcomeNote]);
      setActiveNoteId(welcomeNote.id);
    }

    // Check auth status
    fetch('/api/auth/status')
      .then(res => res.json())
      .then(data => setIsAuthenticated(data.isAuthenticated));
  }, []);

  // Save to local storage
  useEffect(() => {
    if (notes.length > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
    }
  }, [notes]);

  const activeNote = notes.find(n => n.id === activeNoteId);

  const handleAddNote = (parentId: string | null = null) => {
    const newNote: Note = {
      id: crypto.randomUUID(),
      title: '',
      content: { type: 'doc', content: [] },
      parentId,
      updatedAt: new Date().toISOString()
    };
    setNotes(prev => [...prev, newNote]);
    setActiveNoteId(newNote.id);
  };

  const handleDeleteNote = (id: string) => {
    setNotes(prev => {
      const filtered = prev.filter(n => n.id !== id && n.parentId !== id);
      if (activeNoteId === id) {
        setActiveNoteId(filtered.length > 0 ? filtered[0].id : null);
      }
      return filtered;
    });
    toast.success('Note deleted');
  };

  const handleUpdateNote = (content: any) => {
    if (!activeNoteId) return;
    
    setNotes(prev => prev.map(n => {
      if (n.id === activeNoteId) {
        // Extract title from first heading if possible
        let title = n.title;
        if (content.content?.[0]?.type === 'heading') {
          title = content.content[0].content?.[0]?.text || 'Untitled';
        }
        return { ...n, content, title, updatedAt: new Date().toISOString() };
      }
      return n;
    }));
  };

  const handleLogin = async () => {
    try {
      const res = await fetch('/api/auth/url');
      const { url } = await res.json();
      const authWindow = window.open(url, 'oauth_popup', 'width=600,height=700');
      
      const handleMessage = (event: MessageEvent) => {
        if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
          setIsAuthenticated(true);
          toast.success('Connected to Google Drive');
          window.removeEventListener('message', handleMessage);
        }
      };
      window.addEventListener('message', handleMessage);
    } catch (error) {
      toast.error('Failed to connect to Google Drive');
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setIsAuthenticated(false);
    toast.success('Signed out');
  };

  const handleSync = async () => {
    if (!isAuthenticated) return;
    setIsSyncing(true);
    try {
      // In a real app, we'd sync each note. For this demo, we'll save the whole collection as one file.
      await fetch('/api/drive/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'main_backup',
          content: notes
        })
      });
      toast.success('Synced with Google Drive');
    } catch (error) {
      toast.error('Sync failed');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleInsert = (content: string) => {
    // Try to extract math blocks and insert them properly
    // This is a bit complex, so we'll just copy to clipboard and notify
    toast.info('Response copied. You can paste it into your note.');
    navigator.clipboard.writeText(content);
  };

  return (
    <div className="flex h-screen w-screen bg-white text-zinc-900 overflow-hidden font-sans selection:bg-zinc-200">
      <Toaster position="bottom-right" richColors />
      
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.div
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 'auto', opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
          >
            <Sidebar
              notes={notes}
              activeNoteId={activeNoteId}
              onNoteSelect={setActiveNoteId}
              onAddNote={handleAddNote}
              onDeleteNote={handleDeleteNote}
              isAuthenticated={isAuthenticated}
              onLogin={handleLogin}
              onLogout={handleLogout}
              isSyncing={isSyncing}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <main className="flex-1 flex flex-col relative min-w-0">
        <header className="h-12 border-b border-zinc-50 flex items-center justify-between px-4 shrink-0">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="p-1.5 hover:bg-zinc-100 rounded-md text-zinc-400 transition-colors"
            >
              <Menu size={18} />
            </button>
            <div className="text-xs text-zinc-400 font-medium truncate max-w-[200px] flex items-center gap-2">
              {activeNote?.title || 'Untitled'}
              <span className="opacity-50 scale-75"><InlineMath math="x^2+y^2=z^2" /></span>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            {isAuthenticated && (
              <button
                onClick={handleSync}
                disabled={isSyncing}
                className="p-1.5 hover:bg-zinc-100 rounded-md text-zinc-400 transition-colors disabled:opacity-50"
                title="Sync now"
              >
                <Cloud size={18} />
              </button>
            )}
            <button
              onClick={() => setShowChat(!showChat)}
              className={cn(
                "p-1.5 rounded-md transition-all flex items-center gap-2 px-3",
                showChat ? "bg-zinc-900 text-white" : "hover:bg-zinc-100 text-zinc-400"
              )}
            >
              <Sparkles size={16} />
              <span className="text-xs font-medium">Ask Gemini</span>
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-hidden">
          {activeNote ? (
            <Editor
              content={activeNote.content}
              onChange={handleUpdateNote}
            />
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-zinc-300 space-y-4">
              <FileText size={48} strokeWidth={1} />
              <p className="text-sm">Select a note or create a new one</p>
            </div>
          )}
        </div>
      </main>

      <AnimatePresence>
        {showChat && (
          <motion.div
            initial={{ x: 400, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 400, opacity: 0 }}
            transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
            className="z-20"
          >
            <GeminiChat onInsert={handleInsert} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
