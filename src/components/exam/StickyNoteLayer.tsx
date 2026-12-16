import { useEffect, useRef, useState } from 'react';
import type { AnnotationItem } from '@/type/annotation';
import { makeClientId } from '@/hooks/useAnnotations';

const NOTE_COLOR = '#fde047';
const LONG_PRESS_MS = 550;
const LONG_PRESS_MOVE_TOLERANCE = 6;
const NOTE_WIDTH = 190;
// Không tạo note khi giữ chuột trên các phần tử tương tác
const INTERACTIVE = 'input,textarea,select,button,a,audio,video,label,[contenteditable="true"],[data-annotation-ui]';

const round = (n: number) => Math.round(n * 10) / 10;

type Props = {
  /** ID của part trong DB - note gắn với partId này */
  partId: string | number;
  /** Vùng chứa note: mỗi panel có scroll / vị trí riêng dùng 1 zone riêng (vd. 'main', 'questions') */
  zone?: string;
  /** Annotation của part này (chỉ NOTE được dùng, HIGHLIGHT do AnnotatableText lo) */
  annotations: AnnotationItem[];
  onAdd: (item: AnnotationItem) => void;
  onUpdate: (clientId: string, patch: Partial<AnnotationItem>) => void;
  onRemove: (clientId: string) => void;
  /** Bao quanh TOÀN BỘ khu vực của part (tiêu đề, ảnh, audio, đoạn văn...) - part không có chữ vẫn đặt được note */
  children: React.ReactNode;
  className?: string;
};

/**
 * Lớp sticky note độc lập với chữ: giữ chuột ở bất kỳ chỗ nào trong vùng bao quanh sẽ tạo 1 chấm tròn,
 * rê chuột vào chấm thì mở thành ô nhập như giấy note.
 * Toạ độ (startX,startY) tính bằng px từ góc trên-trái của vùng này.
 */
export default function StickyNoteLayer({ partId, zone = 'main', annotations, onAdd, onUpdate, onRemove, children, className }: Props) {
  const pid = String(partId);
  const outerRef = useRef<HTMLDivElement>(null);
  const [focusNoteId, setFocusNoteId] = useState<string | null>(null);
  const pressRef = useRef<{ timer: number; x: number; y: number } | null>(null);

  const notes = annotations.filter((a) => a.type === 'NOTE' && a.zone === zone);

  const cancelPress = () => {
    if (pressRef.current) {
      window.clearTimeout(pressRef.current.timer);
      pressRef.current = null;
    }
  };

  const handlePointerDown = (event: React.PointerEvent) => {
    if (event.button !== 0 || (event.target as HTMLElement).closest(INTERACTIVE)) return;
    cancelPress();

    const outer = outerRef.current;
    if (!outer) return;
    const clientX = event.clientX;
    const clientY = event.clientY;

    const timer = window.setTimeout(() => {
      pressRef.current = null;
      // Đang bôi đen chữ thì đó là thao tác highlight, không tạo note
      const sel = window.getSelection();
      if (sel && !sel.isCollapsed) return;
      const o = outer.getBoundingClientRect();
      const note: AnnotationItem = {
        clientId: makeClientId(),
        partId: pid,
        zone,
        type: 'NOTE',
        startOffset: 0,
        endOffset: 0,
        selectedText: '',
        noteText: '',
        color: NOTE_COLOR,
        startX: round(clientX - o.left),
        startY: round(clientY - o.top),
        endX: null,
        endY: null,
      };
      onAdd(note);
      setFocusNoteId(note.clientId);
    }, LONG_PRESS_MS);

    pressRef.current = { timer, x: clientX, y: clientY };
  };

  const handlePointerMove = (event: React.PointerEvent) => {
    const p = pressRef.current;
    if (!p) return;
    if (Math.hypot(event.clientX - p.x, event.clientY - p.y) > LONG_PRESS_MOVE_TOLERANCE) cancelPress();
  };

  useEffect(() => cancelPress, []);

  return (
    <div
      ref={outerRef}
      className={`relative ${className ?? ''}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={cancelPress}
      onPointerCancel={cancelPress}
      onPointerLeave={cancelPress}
    >
      {children}

      {notes.map((note) => (
        <StickyNote
          key={note.clientId}
          note={note}
          containerWidth={outerRef.current?.clientWidth ?? 0}
          autoFocus={focusNoteId === note.clientId}
          onAutoFocused={() => setFocusNoteId(null)}
          onChange={(value) => onUpdate(note.clientId, { noteText: value })}
          onDelete={() => onRemove(note.clientId)}
        />
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Sticky note: chấm tròn nhỏ, rê chuột vào thì mở rộng thành ô nhập như giấy note
// ---------------------------------------------------------------------------
type StickyNoteProps = {
  note: AnnotationItem;
  containerWidth: number;
  autoFocus: boolean;
  onAutoFocused: () => void;
  onChange: (value: string) => void;
  onDelete: () => void;
};

function StickyNote({ note, containerWidth, autoFocus, onAutoFocused, onChange, onDelete }: StickyNoteProps) {
  const [hover, setHover] = useState(false);
  const [focused, setFocused] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const expanded = hover || focused || autoFocus;

  const x = note.startX ?? 0;
  const y = note.startY ?? 0;
  // Anchor tại mép trái của chấm (x - 7) để chuột đang trên chấm vẫn nằm trong ô mở rộng -> không bị chớp
  const left = containerWidth > 0 ? Math.max(0, Math.min(x - 7, containerWidth - NOTE_WIDTH)) : x - 7;

  useEffect(() => {
    if (autoFocus && textareaRef.current) {
      textareaRef.current.focus();
      onAutoFocused();
    }
  }, [autoFocus, onAutoFocused]);

  return (
    <div
      data-annotation-ui
      className="absolute z-20"
      style={{ left: expanded ? left : x - 7, top: y - 7 }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onPointerDown={(e) => e.stopPropagation()}
      onMouseUp={(e) => e.stopPropagation()}
    >
      {expanded ? (
        <div
          className="rounded-sm border border-yellow-400 shadow-lg"
          style={{ width: NOTE_WIDTH, backgroundColor: note.color ?? NOTE_COLOR }}
        >
          <div className="flex items-center justify-between px-2 pt-1 text-[11px] font-semibold text-yellow-900/70">
            <span>Note</span>
            <button
              type="button"
              aria-label="Delete note"
              title="Delete note"
              onClick={onDelete}
              className="px-1 text-sm leading-none hover:text-red-600"
            >
              ×
            </button>
          </div>
          <textarea
            ref={textareaRef}
            value={note.noteText ?? ''}
            onChange={(e) => onChange(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => {
              setFocused(false);
              // Note trống không có ý nghĩa -> bỏ khi rời ô nhập
              if (!(note.noteText ?? '').trim()) onDelete();
            }}
            rows={4}
            maxLength={2000}
            placeholder="Type a note..."
            className="block w-full resize-none bg-transparent px-2 pb-2 text-xs text-gray-900 outline-none placeholder:text-yellow-900/40"
          />
        </div>
      ) : (
        <div
          title={note.noteText || 'Note'}
          className="h-3.5 w-3.5 cursor-pointer rounded-full border border-yellow-600 shadow"
          style={{ backgroundColor: note.color ?? NOTE_COLOR }}
        />
      )}
    </div>
  );
}
