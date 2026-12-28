import { useState } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import {
  Bold,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Quote,
  Redo2,
  Underline,
  Undo2,
  Unlink,
  type LucideIcon,
} from 'lucide-react';
import { articleHtml } from '@/lib/articleHtml';

export default function PostWriter({ initial }: { initial: string }) {
  const [insert, setInsert] = useState<'link' | 'image' | null>(null);
  const [url, setUrl] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        link: { openOnClick: false, defaultProtocol: 'https' },
      }),
      Image,
    ],
    content: articleHtml(initial),
    shouldRerenderOnTransaction: true,
    editorProps: {
      attributes: {
        class: 'article-body min-h-80 px-5 py-5 text-base font-normal leading-7 outline-none',
        'aria-label': 'Article',
        role: 'textbox',
        'aria-multiline': 'true',
      },
    },
  });
  if (!editor) return null;
  const words = editor.getText().trim().split(/\s+/).filter(Boolean).length;
  function open(type: 'link' | 'image') {
    setUrl(type === 'link' ? (editor?.getAttributes('link').href ?? '') : '');
    setDescription('');
    setError('');
    setInsert(type);
  }
  function apply() {
    if (!editor) return;
    const address = url.trim();
    if (!/^https:\/\/\S+$/.test(address) || !URL.canParse(address)) {
      setError('Enter a valid HTTPS address.');
      return;
    }
    const chain = editor.chain().focus();
    if (insert === 'image') chain.setImage({ src: address, alt: description.trim() }).run();
    else if (editor.state.selection.empty && !editor.isActive('link')) {
      chain
        .insertContent({
          type: 'text',
          text: description.trim() || address,
          marks: [{ type: 'link', attrs: { href: address } }],
        })
        .run();
    } else chain.extendMarkRange('link').setLink({ href: address }).run();
    setInsert(null);
  }
  const tools: [string, LucideIcon, () => void, boolean?][] = [
    [
      'Heading',
      Heading2,
      () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
      editor.isActive('heading', { level: 2 }),
    ],
    [
      'Subheading',
      Heading3,
      () => editor.chain().focus().toggleHeading({ level: 3 }).run(),
      editor.isActive('heading', { level: 3 }),
    ],
    ['Bold', Bold, () => editor.chain().focus().toggleBold().run(), editor.isActive('bold')],
    ['Italic', Italic, () => editor.chain().focus().toggleItalic().run(), editor.isActive('italic')],
    [
      'Underline',
      Underline,
      () => editor.chain().focus().toggleUnderline().run(),
      editor.isActive('underline'),
    ],
    [
      'Bullet list',
      List,
      () => editor.chain().focus().toggleBulletList().run(),
      editor.isActive('bulletList'),
    ],
    [
      'Numbered list',
      ListOrdered,
      () => editor.chain().focus().toggleOrderedList().run(),
      editor.isActive('orderedList'),
    ],
    ['Quote', Quote, () => editor.chain().focus().toggleBlockquote().run(), editor.isActive('blockquote')],
    ['Divider', Minus, () => editor.chain().focus().setHorizontalRule().run()],
    ['Add link', Link2, () => open('link'), editor.isActive('link')],
    ['Remove link', Unlink, () => editor.chain().focus().extendMarkRange('link').unsetLink().run()],
    ['Insert image', ImagePlus, () => open('image')],
    ['Undo', Undo2, () => editor.chain().focus().undo().run()],
    ['Redo', Redo2, () => editor.chain().focus().redo().run()],
  ];
  return (
    <div className="min-w-0">
      <div className="mb-2 flex justify-between">
        Article <span className="text-xs font-normal text-ink/60">{words} words</span>
      </div>
      <input name="body" type="hidden" value={editor.isEmpty ? '' : editor.getHTML()} />
      <div className="rounded-xl border focus-within:border-green">
        <div className="sticky top-0 z-10 rounded-t-xl border-b bg-cream p-2">
          <div className="flex flex-wrap gap-1" role="group" aria-label="Article formatting">
            {tools.map(([name, Icon, action, active]) => (
              <button
                key={name}
                type="button"
                title={name}
                aria-label={name}
                aria-pressed={active}
                onMouseDown={(event) => event.preventDefault()}
                onClick={action}
                className="rounded-lg p-2 text-green-dark hover:bg-white aria-pressed:bg-green-dark aria-pressed:text-white"
              >
                <Icon size={18} />
              </button>
            ))}
          </div>
          {insert && (
            <div
              className="mt-2 flex flex-wrap items-center gap-2"
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  apply();
                }
                if (event.key === 'Escape') setInsert(null);
              }}
            >
              <input
                autoFocus
                className="min-w-0 flex-1 basis-52 rounded-lg border p-2"
                aria-label="URL"
                placeholder="https://"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
              {(insert === 'image' || (editor.state.selection.empty && !editor.isActive('link'))) && (
                <input
                  className="min-w-0 flex-1 basis-40 rounded-lg border p-2"
                  aria-label="Description"
                  placeholder={insert === 'image' ? 'Image alt text' : 'Link text'}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              )}
              <button className="rounded-lg bg-green px-4 py-2 text-white" type="button" onClick={apply}>
                Apply
              </button>
              <button type="button" onClick={() => setInsert(null)}>
                Cancel
              </button>
              {error && (
                <p className="w-full text-maroon" role="alert">
                  {error}
                </p>
              )}
            </div>
          )}
        </div>
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
