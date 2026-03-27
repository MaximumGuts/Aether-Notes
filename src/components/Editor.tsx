import { EditorContent, useEditor } from '@tiptap/react';
import { BubbleMenu } from '@tiptap/react/menus';
import { StarterKit } from '@tiptap/starter-kit';
import { Placeholder } from '@tiptap/extension-placeholder';
import { TaskList } from '@tiptap/extension-task-list';
import { TaskItem } from '@tiptap/extension-task-item';
import { Link } from '@tiptap/extension-link';
import { Underline } from '@tiptap/extension-underline';
import { TextStyle } from '@tiptap/extension-text-style';
import { Color } from '@tiptap/extension-color';
import { Highlight } from '@tiptap/extension-highlight';
import { FontFamily } from '@tiptap/extension-font-family';
import { Table } from '@tiptap/extension-table';
import { TableRow } from '@tiptap/extension-table-row';
import { TableHeader } from '@tiptap/extension-table-header';
import { TableCell } from '@tiptap/extension-table-cell';
import { Image } from '@tiptap/extension-image';
import { TextAlign } from '@tiptap/extension-text-align';
import { useEffect, useState } from 'react';
import { MathNode } from './MathExtension';
import { cn } from '../lib/utils';
import { 
  Bold, 
  Italic, 
  Underline as UnderlineIcon, 
  Type, 
  Highlighter, 
  Palette, 
  Table as TableIcon, 
  Image as ImageIcon, 
  Heading1, 
  Heading2, 
  Heading3, 
  AlignLeft, 
  AlignCenter, 
  AlignRight,
  Plus,
  Sigma,
  FileCode,
  FileSpreadsheet,
  File as FileIcon,
  Trash2,
  PlusSquare,
  MinusSquare,
  Columns,
  Rows,
  Check,
  X
} from 'lucide-react';

interface EditorProps {
  content: any;
  onChange: (content: any) => void;
  placeholder?: string;
}

export default function Editor({ content, onChange, placeholder = 'Start writing...' }: EditorProps) {
  const [isToolbarVisible, setIsToolbarVisible] = useState(false);
  const [activeInput, setActiveInput] = useState<'image' | 'pdf' | 'excel' | 'formula' | 'color' | null>(null);
  const [inputValue, setInputValue] = useState('');

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3],
        },
        codeBlock: false,
      }),
      Placeholder.configure({
        placeholder,
      }),
      Underline,
      TextStyle,
      Color,
      FontFamily,
      Highlight.configure({ multicolor: true }),
      TaskList,
      TaskItem.configure({
        nested: true,
      }),
      Table.configure({
        resizable: true,
      }),
      TableRow,
      TableHeader,
      TableCell,
      Image.configure({
        allowBase64: true,
      }),
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
      Link.configure({
        openOnClick: true,
        autolink: true,
        HTMLAttributes: {
          target: '_blank',
          rel: 'noopener noreferrer',
          class: 'text-zinc-900 underline decoration-zinc-300 underline-offset-4 hover:decoration-zinc-900 transition-colors cursor-pointer',
        },
      }),
      MathNode,
    ],
    content,
    onCreate: ({ editor }) => {
      console.log('Editor extensions:', editor.extensionManager.extensions.map(e => e.name));
    },
    onUpdate: ({ editor }) => {
      onChange(editor.getJSON());
    },
    editorProps: {
      attributes: {
        class: 'prose prose-zinc max-w-none focus:outline-none min-h-[calc(100vh-200px)] pb-32 selection:bg-zinc-200',
      },
    },
  });

  // Use a ref to prevent infinite loops and cursor jumps
  useEffect(() => {
    if (!editor) return;

    const currentJSON = JSON.stringify(editor.getJSON());
    const nextJSON = JSON.stringify(content);

    if (currentJSON !== nextJSON) {
      editor.commands.setContent(content);
    }
  }, [content, editor]);

  if (!editor) {
    return null;
  }

  const handleConfirm = () => {
    if (!inputValue && activeInput !== 'formula') {
      setActiveInput(null);
      return;
    }

    switch (activeInput) {
      case 'image':
        editor.chain().focus().setImage({ src: inputValue }).run();
        break;
      case 'pdf': {
        const { from, to } = editor.state.selection;
        if (from === to) {
          editor.chain().focus().insertContent([
            {
              type: 'text',
              text: '📄 PDF Document ',
              marks: [{ type: 'link', attrs: { href: inputValue } }],
            },
          ]).run();
        } else {
          editor.chain().focus().setLink({ href: inputValue }).run();
        }
        break;
      }
      case 'excel': {
        const { from, to } = editor.state.selection;
        if (from === to) {
          editor.chain().focus().insertContent([
            {
              type: 'text',
              text: '📊 Excel Spreadsheet ',
              marks: [{ type: 'link', attrs: { href: inputValue } }],
            },
          ]).run();
        } else {
          editor.chain().focus().setLink({ href: inputValue }).run();
        }
        break;
      }
      case 'formula':
        editor.chain().focus().insertContent([
          {
            type: 'math',
            attrs: { latex: inputValue || 'E=mc^2' }
          },
          { type: 'text', text: ' ' }
        ]).run();
        break;
      case 'color':
        editor.chain().focus().setColor(inputValue).run();
        break;
    }

    setInputValue('');
    setActiveInput(null);
  };

  const getPlaceholder = (type: string) => {
    switch (type) {
      case 'image': return 'Enter image URL...';
      case 'pdf': return 'Enter PDF URL...';
      case 'excel': return 'Enter Excel URL...';
      case 'formula': return 'Enter LaTeX (e.g. E=mc^2)...';
      case 'color': return 'Enter hex color (e.g. #ff0000)...';
      default: return 'Enter value...';
    }
  };

  return (
    <div className="w-full h-full overflow-y-auto scroll-smooth group">
      <div className="max-w-3xl mx-auto px-6 py-20 md:py-32">
        {editor && (
          <BubbleMenu editor={editor} pluginKey="textMenu" updateDelay={100}>
            <div className="flex items-center gap-0.5 bg-white border border-zinc-200 rounded-lg shadow-lg p-1 animate-in fade-in zoom-in duration-200">
              {activeInput === 'color' ? (
                <div className="flex items-center gap-2 px-2 py-0.5">
                  <input 
                    autoFocus
                    className="bg-transparent outline-none text-xs min-w-[120px]"
                    placeholder="Hex color (e.g. #ff0000)..."
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleConfirm();
                      }
                      if (e.key === 'Escape') setActiveInput(null);
                    }}
                  />
                  <button onClick={handleConfirm} className="p-1 hover:bg-zinc-100 rounded text-zinc-900">
                    <Check size={12} />
                  </button>
                  <button onClick={() => setActiveInput(null)} className="p-1 hover:bg-zinc-100 rounded text-zinc-400">
                    <X size={12} />
                  </button>
                </div>
              ) : (
                <>
                  <button
                    onClick={() => editor.chain().focus().toggleBold().run()}
                    className={cn("p-1.5 rounded hover:bg-zinc-100 transition-colors", editor.isActive('bold') && "bg-zinc-100 text-zinc-900")}
                  >
                    <Bold size={14} />
                  </button>
                  <button
                    onClick={() => editor.chain().focus().toggleItalic().run()}
                    className={cn("p-1.5 rounded hover:bg-zinc-100 transition-colors", editor.isActive('italic') && "bg-zinc-100 text-zinc-900")}
                  >
                    <Italic size={14} />
                  </button>
                  <button
                    onClick={() => editor.chain().focus().toggleUnderline().run()}
                    className={cn("p-1.5 rounded hover:bg-zinc-100 transition-colors", editor.isActive('underline') && "bg-zinc-100 text-zinc-900")}
                  >
                    <UnderlineIcon size={14} />
                  </button>
                  <div className="w-px h-4 bg-zinc-200 mx-1" />
                  <button
                    onClick={() => editor.chain().focus().toggleHighlight({ color: '#ffeb3b' }).run()}
                    className={cn("p-1.5 rounded hover:bg-zinc-100 transition-colors", editor.isActive('highlight') && "bg-yellow-100 text-zinc-900")}
                  >
                    <Highlighter size={14} />
                  </button>
                  <button
                    onClick={() => {
                      setInputValue('');
                      setActiveInput('color');
                    }}
                    className="p-1.5 rounded hover:bg-zinc-100 transition-colors"
                  >
                    <Palette size={14} />
                  </button>
                </>
              )}
            </div>
          </BubbleMenu>
        )}

        {/* Table Bubble Menu */}
        {editor && (
          <BubbleMenu 
            editor={editor} 
            pluginKey="tableMenu"
            shouldShow={({ editor }) => editor.isActive('table')}
            updateDelay={100}
          >
            <div className="flex items-center gap-0.5 bg-white border border-zinc-200 rounded-lg shadow-lg p-1 animate-in fade-in zoom-in duration-200">
              <button
                onClick={() => editor.chain().focus().addColumnBefore().run()}
                className="p-1.5 rounded hover:bg-zinc-100 transition-colors"
                title="Add Column Before"
              >
                <Columns size={14} className="rotate-90" />
              </button>
              <button
                onClick={() => editor.chain().focus().addColumnAfter().run()}
                className="p-1.5 rounded hover:bg-zinc-100 transition-colors"
                title="Add Column After"
              >
                <Columns size={14} className="-rotate-90" />
              </button>
              <button
                onClick={() => editor.chain().focus().deleteColumn().run()}
                className="p-1.5 rounded hover:bg-zinc-100 transition-colors text-red-500"
                title="Delete Column"
              >
                <MinusSquare size={14} />
              </button>
              <div className="w-px h-4 bg-zinc-200 mx-1" />
              <button
                onClick={() => editor.chain().focus().addRowBefore().run()}
                className="p-1.5 rounded hover:bg-zinc-100 transition-colors"
                title="Add Row Before"
              >
                <Rows size={14} />
              </button>
              <button
                onClick={() => editor.chain().focus().addRowAfter().run()}
                className="p-1.5 rounded hover:bg-zinc-100 transition-colors"
                title="Add Row After"
              >
                <Rows size={14} className="rotate-180" />
              </button>
              <button
                onClick={() => editor.chain().focus().deleteRow().run()}
                className="p-1.5 rounded hover:bg-zinc-100 transition-colors text-red-500"
                title="Delete Row"
              >
                <MinusSquare size={14} className="rotate-90" />
              </button>
              <div className="w-px h-4 bg-zinc-200 mx-1" />
              <button
                onClick={() => editor.chain().focus().deleteTable().run()}
                className="p-1.5 rounded hover:bg-zinc-100 transition-colors text-red-600 font-bold"
                title="Delete Table"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </BubbleMenu>
        )}

        <EditorContent editor={editor} />
      </div>
      
      {/* Floating Action Menu */}
      {editor && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 flex items-center bg-white/80 backdrop-blur-md border border-zinc-200 rounded-full shadow-2xl px-2 py-1.5 z-50 transition-all hover:scale-[1.02]">
          {activeInput ? (
            <div className="flex items-center gap-2 px-3 py-1 min-w-[300px]">
              <input 
                autoFocus
                className="bg-transparent outline-none text-sm flex-1 font-sans"
                placeholder={getPlaceholder(activeInput)}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleConfirm();
                  }
                  if (e.key === 'Escape') setActiveInput(null);
                }}
              />
              <button 
                onClick={handleConfirm}
                className="p-1.5 hover:bg-zinc-100 rounded-full text-zinc-900 transition-colors"
              >
                <Check size={14} />
              </button>
              <button 
                onClick={() => setActiveInput(null)}
                className="p-1.5 hover:bg-zinc-100 rounded-full text-zinc-400 transition-colors"
              >
                <X size={14} />
              </button>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-1 px-2">
                <button 
                  onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
                  className={cn("p-2 rounded-full hover:bg-zinc-100 transition-all", editor.isActive('heading', { level: 1 }) && "bg-zinc-100")}
                  title="Heading 1"
                >
                  <Heading1 size={16} />
                </button>
                <button 
                  onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
                  className={cn("p-2 rounded-full hover:bg-zinc-100 transition-all", editor.isActive('heading', { level: 2 }) && "bg-zinc-100")}
                  title="Heading 2"
                >
                  <Heading2 size={16} />
                </button>
                <button 
                  onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
                  className={cn("p-2 rounded-full hover:bg-zinc-100 transition-all", editor.isActive('heading', { level: 3 }) && "bg-zinc-100")}
                  title="Heading 3"
                >
                  <Heading3 size={16} />
                </button>
              </div>
              
              <div className="w-px h-6 bg-zinc-200" />

              <div className="flex items-center gap-1 px-2">
                <button 
                  onClick={() => editor.chain().focus().setTextAlign('left').run()}
                  className={cn("p-2 rounded-full hover:bg-zinc-100 transition-all", editor.isActive({ textAlign: 'left' }) && "bg-zinc-100")}
                  title="Align Left"
                >
                  <AlignLeft size={16} />
                </button>
                <button 
                  onClick={() => editor.chain().focus().setTextAlign('center').run()}
                  className={cn("p-2 rounded-full hover:bg-zinc-100 transition-all", editor.isActive({ textAlign: 'center' }) && "bg-zinc-100")}
                  title="Align Center"
                >
                  <AlignCenter size={16} />
                </button>
                <button 
                  onClick={() => editor.chain().focus().setTextAlign('right').run()}
                  className={cn("p-2 rounded-full hover:bg-zinc-100 transition-all", editor.isActive({ textAlign: 'right' }) && "bg-zinc-100")}
                  title="Align Right"
                >
                  <AlignRight size={16} />
                </button>
              </div>
              
              <div className="w-px h-6 bg-zinc-200" />
              
              <div className="flex items-center gap-1 px-2">
                <button 
                  onClick={() => {
                    setInputValue('');
                    setActiveInput('image');
                  }}
                  className="p-2 rounded-full hover:bg-zinc-100 transition-all"
                  title="Insert Image"
                >
                  <ImageIcon size={16} />
                </button>
                <button 
                  onClick={() => {
                    setInputValue('');
                    setActiveInput('pdf');
                  }}
                  className="p-2 rounded-full hover:bg-zinc-100 transition-all text-red-600"
                  title="Insert PDF"
                >
                  <FileIcon size={16} />
                </button>
                <button 
                  onClick={() => {
                    setInputValue('');
                    setActiveInput('excel');
                  }}
                  className="p-2 rounded-full hover:bg-zinc-100 transition-all text-green-600"
                  title="Insert Excel"
                >
                  <FileSpreadsheet size={16} />
                </button>
                <button 
                  onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}
                  className="p-2 rounded-full hover:bg-zinc-100 transition-all"
                  title="Insert Table"
                >
                  <TableIcon size={16} />
                </button>
                <button 
                  onClick={() => {
                    setInputValue('E=mc^2');
                    setActiveInput('formula');
                  }}
                  className="p-2 rounded-full hover:bg-zinc-100 transition-all group/math"
                  title="Add Formula"
                >
                  <Sigma size={16} className="group-hover/math:scale-110 transition-transform" />
                </button>
              </div>

              <div className="w-px h-6 bg-zinc-200" />

              <div className="flex items-center gap-1 px-2">
                <button 
                  onClick={() => editor.chain().focus().setFontFamily('Inter').run()}
                  className={cn("p-2 rounded-full hover:bg-zinc-100 text-[10px] font-bold", editor.isActive('textStyle', { fontFamily: 'Inter' }) && "bg-zinc-100")}
                  title="Sans"
                >
                  Ag
                </button>
                <button 
                  onClick={() => editor.chain().focus().setFontFamily('serif').run()}
                  className={cn("p-2 rounded-full hover:bg-zinc-100 text-[10px] font-serif", editor.isActive('textStyle', { fontFamily: 'serif' }) && "bg-zinc-100")}
                  title="Serif"
                >
                  Ag
                </button>
                <button 
                  onClick={() => editor.chain().focus().setFontFamily('JetBrains Mono').run()}
                  className={cn("p-2 rounded-full hover:bg-zinc-100 text-[10px] font-mono", editor.isActive('textStyle', { fontFamily: 'JetBrains Mono' }) && "bg-zinc-100")}
                  title="Mono"
                >
                  Ag
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
