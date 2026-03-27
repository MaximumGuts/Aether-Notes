import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenAI } from "@google/genai";
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';
import { Send, Bot, User, Loader2, Copy, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

interface GeminiChatProps {
  onInsert: (content: string) => void;
}

export default function GeminiChat({ onInsert }: GeminiChatProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = { role: 'user', content: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [...messages, userMessage].map(m => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.content }]
        })),
        config: {
          systemInstruction: "You are a helpful AI assistant integrated into a Notion-like notes app. You can help with writing, summarizing, and explaining complex topics including mathematics. Use LaTeX for mathematical formulas (e.g., $E=mc^2$ or $$\\int x dx$$).",
        }
      });

      const assistantMessage: Message = {
        role: 'assistant',
        content: response.text || 'Sorry, I couldn\'t generate a response.'
      };
      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Gemini error:', error);
      setMessages(prev => [...prev, { role: 'assistant', content: 'Error: Failed to connect to Gemini API.' }]);
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  return (
    <div className="flex flex-col h-full bg-white border-l border-zinc-100 w-80 lg:w-96">
      <div className="p-4 border-b border-zinc-100 flex items-center gap-2">
        <Bot size={18} className="text-zinc-400" />
        <h2 className="text-sm font-medium text-zinc-700">Gemini Assistant</h2>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-6 scroll-smooth">
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center p-8 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-zinc-50 flex items-center justify-center">
              <Bot size={24} className="text-zinc-300" />
            </div>
            <p className="text-sm text-zinc-400">
              Ask Gemini to help you write, summarize, or solve math problems.
            </p>
          </div>
        )}
        
        <AnimatePresence initial={false}>
          {messages.map((message, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={cn(
                "flex flex-col gap-2",
                message.role === 'user' ? "items-end" : "items-start"
              )}
            >
              <div className={cn(
                "max-w-[90%] p-3 rounded-2xl text-sm leading-relaxed",
                message.role === 'user' 
                  ? "bg-zinc-900 text-white rounded-tr-none" 
                  : "bg-zinc-50 text-zinc-800 rounded-tl-none border border-zinc-100"
              )}>
                <div className="markdown-body prose prose-sm max-w-none prose-zinc">
                  <ReactMarkdown
                    remarkPlugins={[remarkMath]}
                    rehypePlugins={[rehypeKatex]}
                  >
                    {message.content}
                  </ReactMarkdown>
                </div>
              </div>
              
              {message.role === 'assistant' && (
                <div className="flex gap-2 ml-1">
                  <button
                    onClick={() => copyToClipboard(message.content, index)}
                    className="p-1.5 rounded-md hover:bg-zinc-100 text-zinc-400 transition-colors"
                    title="Copy to clipboard"
                  >
                    {copiedIndex === index ? <Check size={14} /> : <Copy size={14} />}
                  </button>
                  <button
                    onClick={() => onInsert(message.content)}
                    className="text-[10px] font-medium uppercase tracking-wider text-zinc-400 hover:text-zinc-900 transition-colors"
                  >
                    Insert into note
                  </button>
                </div>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
        
        {isLoading && (
          <div className="flex items-center gap-2 text-zinc-400">
            <Loader2 size={14} className="animate-spin" />
            <span className="text-xs">Gemini is thinking...</span>
          </div>
        )}
      </div>

      <div className="p-4 border-t border-zinc-100">
        <div className="relative">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Ask anything..."
            className="w-full p-3 pr-12 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-zinc-200 transition-all resize-none min-h-[44px] max-h-32"
            rows={1}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            className="absolute right-2 bottom-2 p-1.5 rounded-lg bg-zinc-900 text-white disabled:opacity-30 disabled:cursor-not-allowed transition-all"
          >
            <Send size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
