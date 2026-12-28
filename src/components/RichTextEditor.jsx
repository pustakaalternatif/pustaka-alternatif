import React, { useEffect, useRef } from 'react';
import {
  Bold,
  Italic,
  List,
  ListOrdered,
  Quote,
  RemoveFormatting,
  Underline,
} from 'lucide-react';
import { plainTextToHtml, sanitizeRichHtml, stripHtml } from '../lib/richText.js';

export function RichTextEditor({
  value = '',
  onChange,
  placeholder = 'Tuliskan teks di sini…',
  minHeight = 140,
  compact = false,
  maxLength,
  ariaLabel,
}) {
  const editorRef = useRef(null);
  const lastHtmlRef = useRef('');

  useEffect(() => {
    // New lines become real paragraphs (<p>) instead of <div>.
    try { document.execCommand('defaultParagraphSeparator', false, 'p'); } catch { /* not supported */ }
  }, []);

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    const normalized = value ? sanitizeRichHtml(plainTextToHtml(value)) : '';
    if (normalized !== lastHtmlRef.current && el.innerHTML !== normalized) {
      el.innerHTML = normalized;
      lastHtmlRef.current = normalized;
    }
  }, [value]);

  const emitChange = () => {
    const el = editorRef.current;
    if (!el) return;
    const rawHtml = el.innerHTML;
    const plain = stripHtml(rawHtml);
    if (!plain) {
      lastHtmlRef.current = '';
      onChange?.('');
      return;
    }
    const clean = sanitizeRichHtml(rawHtml);
    lastHtmlRef.current = clean;
    onChange?.(clean);
  };

  const exec = (command, arg = null) => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    document.execCommand(command, false, arg);
    emitChange();
  };

  const handlePaste = (event) => {
    event.preventDefault();
    const text = event.clipboardData?.getData('text/plain') || '';
    if (text) {
      document.execCommand('insertText', false, text);
      emitChange();
    }
  };

  const currentLength = stripHtml(value).length;

  return (
    <div className={`rte-wrapper ${compact ? 'rte-compact' : ''}`}>
      <div className="rte-toolbar" role="toolbar" aria-label="Format teks">
        <button
          type="button"
          className="rte-btn"
          title="Tebal (Ctrl+B)"
          aria-label="Tebal"
          onMouseDown={(e) => { e.preventDefault(); exec('bold'); }}
        >
          <Bold size={14} />
        </button>
        <button
          type="button"
          className="rte-btn"
          title="Miring (Ctrl+I)"
          aria-label="Miring"
          onMouseDown={(e) => { e.preventDefault(); exec('italic'); }}
        >
          <Italic size={14} />
        </button>
        <button
          type="button"
          className="rte-btn"
          title="Garis bawah (Ctrl+U)"
          aria-label="Garis bawah"
          onMouseDown={(e) => { e.preventDefault(); exec('underline'); }}
        >
          <Underline size={14} />
        </button>
        {!compact && (
          <>
            <span className="rte-sep" aria-hidden="true" />
            <button
              type="button"
              className="rte-btn"
              title="Daftar poin"
              aria-label="Daftar poin"
              onMouseDown={(e) => { e.preventDefault(); exec('insertUnorderedList'); }}
            >
              <List size={14} />
            </button>
            <button
              type="button"
              className="rte-btn"
              title="Daftar bernomor"
              aria-label="Daftar bernomor"
              onMouseDown={(e) => { e.preventDefault(); exec('insertOrderedList'); }}
            >
              <ListOrdered size={14} />
            </button>
            <button
              type="button"
              className="rte-btn"
              title="Kutipan"
              aria-label="Kutipan"
              onMouseDown={(e) => { e.preventDefault(); exec('formatBlock', 'blockquote'); }}
            >
              <Quote size={14} />
            </button>
          </>
        )}
        <span className="rte-sep" aria-hidden="true" />
        <button
          type="button"
          className="rte-btn"
          title="Hapus format"
          aria-label="Hapus format"
          onMouseDown={(e) => { e.preventDefault(); exec('removeFormat'); }}
        >
          <RemoveFormatting size={14} />
        </button>
        {maxLength ? (
          <span className={`rte-counter ${currentLength > maxLength ? 'is-over' : ''}`}>
            {currentLength.toLocaleString('id-ID')} / {maxLength.toLocaleString('id-ID')}
          </span>
        ) : null}
      </div>
      <div
        ref={editorRef}
        className="rte-editor"
        contentEditable
        role="textbox"
        aria-multiline="true"
        aria-label={ariaLabel || placeholder}
        data-placeholder={placeholder}
        style={{ minHeight: `${minHeight}px` }}
        onInput={emitChange}
        onBlur={emitChange}
        onPaste={handlePaste}
        suppressContentEditableWarning
      />
    </div>
  );
}
