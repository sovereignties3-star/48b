import React, { useState, useEffect, useCallback } from 'react';
import {
  useEditor,
  EditorContent,
  Editor,
  Range,
  JSONContent,
} from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Highlight from '@tiptap/extension-highlight';
import TextAlign from '@tiptap/extension-text-align';
import Superscript from '@tiptap/extension-superscript';
import Subscript from '@tiptap/extension-subscript';
import Placeholder from '@tiptap/extension-placeholder';
import Document from '@tiptap/extension-document';
import Paragraph from '@tiptap/extension-paragraph';
import Text from '@tiptap/extension-text';
import Bold from '@tiptap/extension-bold';
import Italic from '@tiptap/extension-italic';
import Strike from '@tiptap/extension-strike';
import History from '@tiptap/extension-history';
import BulletList from '@tiptap/extension-bullet-list';
import OrderedList from '@tiptap/extension-ordered-list';
import ListItem from '@tiptap/extension-list-item';
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight';
import { common, Language } from 'lowlight';
import css from 'highlight.js/lib/languages/css';
import js from 'highlight.js/lib/languages/javascript';
import ts from 'highlight.js/lib/languages/typescript';
import html from 'highlight.js/lib/languages/xml';

// Extend common languages with specific ones needed
const languages: Record<string, Language> = {
  ...common,
  css,
  javascript,
  typescript,
  html,
};

// Custom extensions for specific HOLC conventions
const HOLCSection = Document.extend({
  name: 'holcSection',
});

const HOLCSubsection = Paragraph.extend({
  name: 'holcSubsection',
  content: 'inline*',
  parseHTML() {
    return [{ tag: 'p.holc-subsection' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['p', { class: 'holc-subsection', ...HTMLAttributes }, 0];
  },
});

const HOLCSubparagraph = Paragraph.extend({
  name: 'holcSubparagraph',
  content: 'inline*',
  parseHTML() {
    return [{ tag: 'p.holc-subparagraph' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['p', { class: 'holc-subparagraph', ...HTMLAttributes }, 0];
  },
});

const HOLCClause = Paragraph.extend({
  name: 'holcClause',
  content: 'inline*',
  parseHTML() {
    return [{ tag: 'p.holc-clause' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['p', { class: 'holc-clause', ...HTMLAttributes }, 0];
  },
});

const HOLCSubclause = Paragraph.extend({
  name: 'holcSubclause',
  content: 'inline*',
  parseHTML() {
    return [{ tag: 'p.holc-subclause' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['p', { class: 'holc-subclause', ...HTMLAttributes }, 0];
  },
});

const HOLCSubsubclause = Paragraph.extend({
  name: 'holcSubsubclause',
  content: 'inline*',
  parseHTML() {
    return [{ tag: 'p.holc-subsubclause' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['p', { class: 'holc-subsubclause', ...HTMLAttributes }, 0];
  },
});

const HOLCDefinition = Paragraph.extend({
  name: 'holcDefinition',
  content: 'inline*',
  parseHTML() {
    return [{ tag: 'p.holc-definition' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['p', { class: 'holc-definition', ...HTMLAttributes }, 0];
  },
});

const HOLCFindings = Paragraph.extend({
  name: 'holcFindings',
  content: 'inline*',
  parseHTML() {
    return [{ tag: 'p.holc-findings' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['p', { class: 'holc-findings', ...HTMLAttributes }, 0];
  },
});

const HOLCStatementOfPurpose = Paragraph.extend({
  name: 'holcStatementOfPurpose',
  content: 'inline*',
  parseHTML() {
    return [{ tag: 'p.holc-statement-of-purpose' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['p', { class: 'holc-statement-of-purpose', ...HTMLAttributes }, 0];
  },
});

const HOLCAuthorizationOfAppropriations = Paragraph.extend({
  name: 'holcAuthorizationOfAppropriations',
  content: 'inline*',
  parseHTML() {
    return [{ tag: 'p.holc-authorization-of-appropriations' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['p', { class: 'holc-authorization-of-appropriations', ...HTMLAttributes }, 0];
  },
});

const HOLCEffectiveDate = Paragraph.extend({
  name: 'holcEffectiveDate',
  content: 'inline*',
  parseHTML() {
    return [{ tag: 'p.holc-effective-date' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['p', { class: 'holc-effective-date', ...HTMLAttributes }, 0];
  },
});

interface DraftingEditorProps {
  initialContent?: JSONContent;
  onChange?: (content: JSONContent) => void;
  placeholder?: string;
}

const DraftingEditor: React.FC<DraftingEditorProps> = ({
  initialContent,
  onChange,
  placeholder,
}) => {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        codeBlock: false, // Use CodeBlockLowlight instead
      }),
      Document.extend({ name: 'holcDocument' }),
      Paragraph,
      Text,
      Bold,
      Italic,
      Strike,
      Underline,
      Highlight,
      Superscript,
      Subscript,
      History,
      TextAlign.configure({
        types: ['heading', 'paragraph', 'holcSubsection', 'holcSubparagraph', 'holcClause', 'holcSubclause', 'holcSubsubclause', 'holcDefinition', 'holcFindings', 'holcStatementOfPurpose', 'holcAuthorizationOfAppropriations', 'holcEffectiveDate'],
      }),
      Placeholder.configure({
        placeholder: placeholder || 'Start drafting...',
      }),
      CodeBlockLowlight.configure({
        lowlight: languages,
      }),
      BulletList,
      OrderedList,
      ListItem,
      HOLCSection,
      HOLCSubsection,
      HOLCSubparagraph,
      HOLCClause,
      HOLCSubclause,
      HOLCSubsubclause,
      HOLCDefinition,
      HOLCFindings,
      HOLCStatementOfPurpose,
      HOLCAuthorizationOfAppropriations,
      HOLCEffectiveDate,
    ],
    content: initialContent,
    onUpdate: ({ editor }) => {
      if (onChange) {
        onChange(editor.getJSON());
      }
    },
  });

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      if (!editor) return;

      // Handle specific HOLC formatting based on context
      if (event.key === 'Enter') {
        const { state } = editor;
        const { schema, selection } = state;
        const { from, to } = selection;
        const node = state.doc.nodeAt(from);

        if (node && node.type.name === 'paragraph') {
          const text = node.textContent.trim();

          // Section numbering convention: SECTION 1. (a)(1)(A)(i)(I)
          if (text.startsWith('SECTION ')) {
            event.preventDefault();
            editor.chain().focus().setHOLCSection().run();
            editor.commands.insertContentAt(from, 'SECTION 1. ');
          } else if (text.startsWith('(a)')) {
            event.preventDefault();
            editor.chain().focus().setHOLCSubsection().run();
            editor.commands.insertContentAt(from, '(a) ');
          } else if (text.match(/^\(\d+\)$/)) {
            event.preventDefault();
            editor.chain().focus().setHOLCSubparagraph().run();
            editor.commands.insertContentAt(from, `(${parseInt(text.substring(1, text.length - 1)) + 1}) `);
          } else if (text.match(/^[A-Z]$/)) {
            event.preventDefault();
            editor.chain().focus().setHOLCClause().run();
            editor.commands.insertContentAt(from, `${String.fromCharCode(text.charCodeAt(0) + 1)} `);
          } else if (text.match(/^[a-z]$/)) {
            event.preventDefault();
            editor.chain().focus().setHOLCSubclause().run();
            editor.commands.insertContentAt(from, `${String.fromCharCode(text.charCodeAt(0) + 1)} `);
          } else if (text.match(/^[ivx]+$/i)) {
            event.preventDefault();
            editor.chain().focus().setHOLCSubsubclause().run();
            // Basic Roman numeral increment, needs more robust implementation for real use
            const romanMap: { [key: string]: number } = {
              i: 1,
              v: 5,
              x: 10,
            };
            const currentNum = romanMap[text.toLowerCase()] || 0;
            const nextNum = currentNum + 1;
            let nextRoman = '';
            if (nextNum === 1) nextRoman = 'i';
            if (nextNum === 2) nextRoman = 'ii';
            if (nextNum === 3) nextRoman = 'iii';
            if (nextNum === 4) nextRoman = 'iv';
            if (nextNum === 5) nextRoman = 'v';
            editor.commands.insertContentAt(from, `${nextRoman} `);
          } else if (text.toLowerCase().startsWith('definition:')) {
            event.preventDefault();
            editor.chain().focus().setHOLCDefinition().run();
            editor.commands.insertContentAt(from, 'Definition: ');
          } else if (text.toLowerCase().startsWith('finding:')) {
            event.preventDefault();
            editor.chain().focus().setHOLCFindings().run();
            editor.commands.insertContentAt(from, 'Finding: ');
          } else if (text.toLowerCase().startsWith('purpose:')) {
            event.preventDefault();
            editor.chain().focus().setHOLCStatementOfPurpose().run();
            editor.commands.insertContentAt(from, 'Purpose: ');
          } else if (text.toLowerCase().startsWith('authorization of appropriations:')) {
            event.preventDefault();
            editor.chain().focus().setHOLCAuthorizationOfAppropriations().run();
            editor.commands.insertContentAt(from, 'Authorization of Appropriations: ');
          } else if (text.toLowerCase().startsWith('effective date:')) {
            event.preventDefault();
            editor.chain().focus().setHOLCEffectiveDate().run();
            editor.commands.insertContentAt(from, 'Effective Date: ');
          }
        }
      }
    },
    [editor]
  );

  useEffect(() => {
    const editorElement = document.querySelector('.ProseMirror');
    editorElement?.addEventListener('keydown', handleKeyDown as any);
    return () => {
      editorElement?.removeEventListener('keydown', handleKeyDown as any);
    };
  }, [handleKeyDown]);

  if (!editor) {
    return null;
  }

  return (
    <div className="drafting-editor-container">
      <div className="toolbar">
        <button
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={editor.isActive('bold') ? 'is-active' : ''}
          title="Bold"
        >
          B
        </button>
        <button
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={editor.isActive('italic') ? 'is-active' : ''}
          title="Italic"
        >
          I
        </button>
        <button
          onClick={() => editor.chain().focus().toggleStrike().run()}
          className={editor.isActive('strike') ? 'is-active' : ''}
          title="Strikethrough"
        >
          S
        </button>
        <button
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          className={editor.isActive('underline') ? 'is-active' : ''}
          title="Underline"
        >
          U
        </button>
        <button
          onClick={() => editor.chain().focus().toggleSuperscript().run()}
          className={editor.isActive('superscript') ? 'is-active' : ''}
          title="Superscript"
        >
          x²
        </button>
        <button
          onClick={() => editor.chain().focus().toggleSubscript().run()}
          className={editor.isActive('subscript') ? 'is-active' : ''}
          title="Subscript"
        >
          x₂
        </button>
        <button
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={editor.isActive('bulletList') ? 'is-active' : ''}
          title="Bullet List"
        >
          •
        </button>
        <button
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={editor.isActive('orderedList') ? 'is-active' : ''}
          title="Ordered List"
        >
          1.
        </button>
        <button
          onClick={() => editor.chain().focus().setTextAlign('left').run()}
          title="Align Left"
        >
          <i className="fas fa-align-left"></i>
        </button>
        <button
          onClick={() => editor.chain().focus().setTextAlign('center').run()}
          title="Align Center"
        >
          <i className="fas fa-align-center"></i>
        </button>
        <button
          onClick={() => editor.chain().focus().setTextAlign('right').run()}
          title="Align Right"
        >
          <i className="fas fa-align-right"></i>
        </button>
        <button
          onClick={() => editor.chain().focus().setTextAlign('justify').run()}
          title="Align Justify"
        >
          <i className="fas fa-align-justify"></i>
        </button>
        <button
          onClick={() => editor.chain().focus().undo().run()}
          title="Undo"
        >
          <i className="fas fa-undo"></i>
        </button>
        <button
          onClick={() => editor.chain().focus().redo().run()}
          title="Redo"
        >
          <i className="fas fa-redo"></i>
        </button>
        <button
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
          className={editor.isActive('codeBlock') ? 'is-active' : ''}
          title="Code Block"
        >
          <i className="fas fa-code"></i>
        </button>
        <button
          onClick={() => editor.chain().focus().setParagraph().run()}
          title="Paragraph"
        >
          P
        </button>
        <button
          onClick={() => editor.chain().focus().setHeading({ level: 1 }).run()}
          title="Heading 1"
        >
          H1
        </button>
        <button
          onClick={() => editor.chain().focus().setHeading({ level: 2 }).run()}
          title="Heading 2"
        >
          H2
        </button>
        <button
          onClick={() => editor.chain().focus().setHeading({ level: 3 }).run()}
          title="Heading 3"
        >
          H3
        </button>
        <button
          onClick={() => editor.chain().focus().setHOLCSection().run()}
          title="HOLC Section"
        >
          SEC
        </button>
        <button
          onClick={() => editor.chain().focus().setHOLCSubsection().run()}
          title="HOLC Subsection"
        >
          (a)
        </button>
        <button
          onClick={() => editor.chain().focus().setHOLCSubparagraph().run()}
          title="HOLC Subparagraph"
        >
          (1)
        </button>
        <button
          onClick={() => editor.chain().focus().setHOLCClause().run()}
          title="HOLC Clause"
        >
          A
        </button>
        <button
          onClick={() => editor.chain().focus().setHOLCSubclause().run()}
          title="HOLC Subclause"
        >
          (i)
        </button>
        <button
          onClick={() => editor.chain().focus().setHOLCSubsubclause().run()}
          title="HOLC Subsubclause"
        >
          (I)
        </button>
        <button
          onClick={() => editor.chain().focus().setHOLCDefinition().run()}
          title="HOLC Definition"
        >
          Def
        </button>
        <button
          onClick={() => editor.chain().focus().setHOLCFindings().run()}
          title="HOLC Findings"
        >
          Find
        </button>
        <button
          onClick={() => editor.chain().focus().setHOLCStatementOfPurpose().run()}
          title="HOLC Statement of Purpose"
        >
          Purp
        </button>
        <button
          onClick={() => editor.chain().focus().setHOLCAuthorizationOfAppropriations().run()}
          title="HOLC Authorization of Appropriations"
        >
          Auth Approp
        </button>
        <button
          onClick={() => editor.chain().focus().setHOLCEffectiveDate().run()}
          title="HOLC Effective Date"
        >
          Eff Date
        </button>
      </div>
      <EditorContent editor={editor} />
    </div>
  );
};

export default DraftingEditor;

/*
 * Research and Sources:
 *
 * 1. HOLC Guide to Legislative Drafting:
 *    - https://www.house.gov/legislative-counsel/legislative-drafting-guide
 *    - This guide is the primary source for understanding the conventions and structure of legislative drafting.
 *
 * 2. Tiptap Editor Documentation:
 *    - https://tiptap.dev/
 *    - Used for building the rich-text editor, understanding extensions, and custom node creation.
 *
 * 3. Tiptap Extensions Used:
 *    - @tiptap/starter-kit: Provides basic editor functionality (bold, italic, etc.).
 *    - @tiptap/extension-underline: For underline formatting.
 *    - @tiptap/extension-highlight: For text highlighting.
 *    - @tiptap/extension-text-align: For text alignment options.
 *    - @tiptap/extension-superscript: For superscript text.
 *    - @tiptap/extension-subscript: For subscript text.
 *    - @tiptap/extension-placeholder: To display placeholder text when the editor is empty.
 *    - @tiptap/extension-document: Base document node.
 *    - @tiptap/extension-paragraph: Base paragraph node.
 *    - @tiptap/extension-text: Base text node.
 *    - @tiptap/extension-bold, @tiptap/extension-italic, @tiptap/extension-strike: Basic text formatting.
 *    - @tiptap/extension-history: For undo/redo functionality.
 *    - @tiptap/extension-bullet-list, @tiptap/extension-ordered-list, @tiptap/extension-list-item: For list formatting.
 *    - @tiptap/extension-code-block-lowlight: For syntax highlighting in code blocks.
 *
 * 4. Lowlight Documentation:
 *    - https://github.com/highlightjs/lowlight
 *    - Used in conjunction with CodeBlockLowlight for syntax highlighting.
 *
 * 5. Font Awesome (for icons):
 *    - https://fontawesome.com/
 *    - Used for toolbar icons (e.g., undo, redo, alignment). Assumes Font Awesome is included in the project's global styles.
 *
 * 6. HOLC Sectioning Conventions (from HOLC Guide):
 *    - Section: SECTION 1.
 *    - Subsection: (a)
 *    - Paragraph: (1)
 *    - Subparagraph: (A)
 *    - Clause: (i)
 *    - Subclause: (I)
 *    - Subsubclause: (a) (lowercase letter) - Note: The guide shows (i) then (I), implying a hierarchy. The implementation here follows the common structure.
 *
 * 7. HOLC Specific Provisions (from HOLC Guide):
 *    - Purposes and findings provisions
 *    - "Authorization of appropriations" provisions
 *    - Effective date provisions
 *    - Definitions
 *
 * 8. Tiptap Custom Node/Extension Development:
 *    - https://tiptap.dev/guide/custom-extensions
 *    - Essential for creating custom nodes like HOLCSection, HOLCSubsection, etc., to enforce specific structural rules.
 *
 * 9. Keyboard Event Handling in React:
 *    - Standard React event handling for capturing Enter key presses to trigger custom formatting logic.
 *
 * 10. JSONContent Type:
 *     - From @tiptap/react, used for representing the editor's content in a structured format.
 */