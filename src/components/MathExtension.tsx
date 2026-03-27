import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer, NodeViewWrapper } from '@tiptap/react';
import React from 'react';
import 'katex/dist/katex.min.css';
import { InlineMath } from 'react-katex';

export const MathNode = Node.create({
  name: 'math',
  group: 'inline',
  inline: true,
  selectable: true,
  draggable: true,
  atom: true, // Treat as a single unit

  addAttributes() {
    return {
      latex: {
        default: 'E=mc^2',
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'span[data-type="math"]',
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return ['span', mergeAttributes(HTMLAttributes, { 'data-type': 'math' })];
  },

  addNodeView() {
    return ReactNodeViewRenderer(MathComponent);
  },
});

const MathComponent = ({ node, updateAttributes, selected }: any) => {
  const [isEditing, setIsEditing] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);

  console.log('MathComponent rendered:', { latex: node.attrs.latex, selected });

  React.useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isEditing]);

  return (
    <NodeViewWrapper className="inline-block align-middle">
      <span 
        className={`inline-flex items-center px-1.5 py-0.5 rounded transition-all cursor-pointer ${selected ? 'ring-2 ring-zinc-400 bg-zinc-100' : 'hover:bg-zinc-50'}`}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setIsEditing(true);
        }}
      >
        {isEditing ? (
          <input
            ref={inputRef}
            className="bg-transparent outline-none font-mono text-sm border-b border-zinc-300 min-w-[60px] px-1"
            value={node.attrs.latex}
            onChange={(e) => updateAttributes({ latex: e.target.value })}
            onBlur={() => setIsEditing(false)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                setIsEditing(false);
              }
              if (e.key === 'Escape') {
                setIsEditing(false);
              }
            }}
          />
        ) : (
          <span className="flex items-center min-h-[1.5em]">
            {node.attrs.latex ? (
              <InlineMath math={node.attrs.latex} />
            ) : (
              <span className="text-zinc-400 italic text-xs">empty formula</span>
            )}
          </span>
        )}
      </span>
    </NodeViewWrapper>
  );
};
