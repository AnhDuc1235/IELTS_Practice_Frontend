import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AnnotationItem } from '@/type/annotation';
import { makeClientId } from '@/hooks/useAnnotations';

const COLORS = [
  { value: '#fde047', label: 'Yellow' },
  { value: '#86efac', label: 'Green' },
  { value: '#93c5fd', label: 'Blue' },
  { value: '#f9a8d4', label: 'Pink' },
  { value: '#fdba74', label: 'Orange' },
];
const SELECTED_TEXT_MAX = 200; // khớp với useAnnotations / backend: chỉ lưu đoạn đầu để kiểm tra
const TOOLBAR_WIDTH = 218;

type Props = {
  /** ID của part trong DB - mọi annotation gắn với partId này */
  partId: string | number;
  /** Vùng chứa: mỗi khối chữ dùng 1 zone riêng (vd. 'main', 'q-12', 'g-3') để offset không lẫn giữa các khối */
  zone?: string;
  /** Nội dung hiển thị (đã sanitize). Offset của highlight tính trên chuỗi này nên phải ổn định giữa các lần render. */
  text: string;
  /** Annotation của part này (chỉ HIGHLIGHT được dùng, NOTE do StickyNoteLayer lo) */
  annotations: AnnotationItem[];
  /** Thay toàn bộ HIGHLIGHT của part (khi tô / cắt / tách vùng). Không đụng tới NOTE. */
  onReplace: (nextHighlights: AnnotationItem[]) => void;
  className?: string;
};

type Toolbar = { x: number; y: number; start: number; end: number };
type Geometry = { startX: number; startY: number; endX: number; endY: number };

const round = (n: number) => Math.round(n * 10) / 10;
const isSpace = (ch: string | undefined) => ch === undefined || /\s/.test(ch);

export default function AnnotatableText({
  partId,
  zone = 'main',
  text,
  annotations,
  onReplace,
  className,
}: Props) {
  const pid = String(partId);
  const outerRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const [toolbar, setToolbar] = useState<Toolbar | null>(null);
  const allHighlights = useMemo(() => annotations.filter((a) => a.type === 'HIGHLIGHT' && a.zone === zone), [annotations, zone]);

  // ---------- Highlight hợp lệ -> các đoạn (segment) để render ----------
  const highlights = useMemo(
    () =>
      allHighlights.filter(
        (a) =>
          a.startOffset < a.endOffset &&
          a.endOffset <= text.length &&
          // Bỏ qua highlight cũ nếu nội dung part đã đổi so với lúc lưu
          text.slice(a.startOffset, a.endOffset).slice(0, SELECTED_TEXT_MAX) === a.selectedText,
      ),
    [allHighlights, text],
  );

  const segments = useMemo(() => {
    const cuts = new Set<number>([0, text.length]);
    highlights.forEach((h) => {
      cuts.add(h.startOffset);
      cuts.add(h.endOffset);
    });
    const points = Array.from(cuts).sort((a, b) => a - b);
    const result: { start: number; end: number; color: string | null; annId: string | null }[] = [];
    for (let i = 0; i < points.length - 1; i++) {
      const start = points[i]!;
      const end = points[i + 1]!;
      // Nếu chồng nhau, annotation tạo sau (đứng sau trong mảng) thắng
      let cover: AnnotationItem | null = null;
      for (const h of highlights) if (h.startOffset <= start && h.endOffset >= end) cover = h;
      result.push({ start, end, color: cover?.color ?? null, annId: cover?.clientId ?? null });
    }
    return result;
  }, [highlights, text]);

  // ---------- Đổi giữa DOM <-> offset ----------
  const resolveOffset = useCallback(
    (node: Node, off: number): number | null => {
      const root = textRef.current;
      if (!root || !root.contains(node)) return null;

      if (node.nodeType === Node.TEXT_NODE) {
        const span = (node.parentElement as HTMLElement | null)?.closest('[data-start]') as HTMLElement | null;
        return span ? Number(span.dataset.start) + off : null;
      }
      const el = node as HTMLElement;
      if (el === root) {
        const child = root.children[off] as HTMLElement | undefined;
        return child ? Number(child.dataset.start) : text.length;
      }
      const span = el.closest('[data-start]') as HTMLElement | null;
      if (span) return Number(span.dataset.start) + (off > 0 ? (span.textContent || '').length : 0);
      return null;
    },
    [text],
  );

  const pointFor = useCallback((offset: number, isEnd: boolean): { node: Node; off: number } | null => {
    const root = textRef.current;
    if (!root) return null;
    const spans = Array.from(root.children) as HTMLElement[];
    for (const span of spans) {
      const s = Number(span.dataset.start);
      const len = (span.textContent || '').length;
      const hit = isEnd ? offset > s && offset <= s + len : offset >= s && offset < s + len;
      if (hit && span.firstChild) return { node: span.firstChild, off: offset - s };
    }
    return null;
  }, []);

  // Toạ độ (px) của vùng [start,end) so với góc trên-trái của container
  const geometryFor = useCallback(
    (start: number, end: number): Geometry | null => {
      const outer = outerRef.current;
      const a = pointFor(start, false);
      const b = pointFor(end, true);
      if (!outer || !a || !b) return null;
      const range = document.createRange();
      range.setStart(a.node, a.off);
      range.setEnd(b.node, b.off);
      const rects = Array.from(range.getClientRects()).filter((r) => r.width > 0 || r.height > 0);
      const first = rects[0];
      const last = rects[rects.length - 1];
      if (!first || !last) return null;
      const o = outer.getBoundingClientRect();
      return {
        startX: round(first.left - o.left),
        startY: round(first.top - o.top),
        endX: round(last.right - o.left),
        endY: round(last.bottom - o.top),
      };
    },
    [pointFor],
  );

  const buildHighlight = useCallback(
    (start: number, end: number, color: string, base?: AnnotationItem): AnnotationItem | null => {
      const geo = geometryFor(start, end);
      return {
        clientId: makeClientId(),
        partId: pid,
        zone,
        type: 'HIGHLIGHT',
        startOffset: start,
        endOffset: end,
        selectedText: text.slice(start, end).slice(0, SELECTED_TEXT_MAX),
        noteText: base?.noteText ?? null,
        color,
        startX: geo?.startX ?? null,
        startY: geo?.startY ?? null,
        endX: geo?.endX ?? null,
        endY: geo?.endY ?? null,
      };
    },
    [geometryFor, pid, text, zone],
  );

  // ---------- Áp dụng màu / bỏ highlight ----------
  const applyColor = useCallback(
    (color: string | null) => {
      if (!toolbar) return;
      const { start, end } = toolbar;
      const next: AnnotationItem[] = [];

      // 1) Cắt / tách các highlight đang chạm vào vùng [start,end)
      for (const a of allHighlights) {
        if (a.endOffset <= start || a.startOffset >= end) {
          next.push(a);
          continue;
        }
        if (a.startOffset < start) {
          const left = buildHighlight(a.startOffset, start, a.color ?? COLORS[0]!.value, a);
          if (left) next.push({ ...left, clientId: a.clientId });
        }
        if (a.endOffset > end) {
          const right = buildHighlight(end, a.endOffset, a.color ?? COLORS[0]!.value, a);
          if (right) next.push(right);
        }
      }

      // 2) Tô màu mới cho vùng chọn (color = null nghĩa là "None" -> chỉ bỏ highlight)
      if (color) {
        const created = buildHighlight(start, end, color);
        if (created) next.push(created);
      }

      onReplace(next);
      setToolbar(null);
      window.getSelection()?.removeAllRanges();
    },
    [allHighlights, buildHighlight, onReplace, toolbar],
  );

  // ---------- Chọn chữ -> hiện popup chọn màu ----------
  const showToolbarForRange = useCallback((start: number, end: number, rect: DOMRect) => {
    const outer = outerRef.current;
    if (!outer) return;
    const o = outer.getBoundingClientRect();
    const maxX = Math.max(0, outer.clientWidth - TOOLBAR_WIDTH);
    const x = Math.min(Math.max(0, rect.left + rect.width / 2 - o.left - TOOLBAR_WIDTH / 2), maxX);
    let y = rect.top - o.top - 46;
    if (y < 0) y = rect.bottom - o.top + 8;
    setToolbar({ x, y, start, end });
  }, []);

  const handleMouseUp = useCallback(
    (event: React.MouseEvent) => {
      if ((event.target as HTMLElement).closest('[data-annotation-ui]')) return;

      // đợi trình duyệt cập nhật selection
      window.setTimeout(() => {
        const sel = window.getSelection();
        const root = textRef.current;
        if (!sel || !root) return;

        // Có kéo chọn chữ
        if (!sel.isCollapsed && sel.rangeCount > 0) {
          const range = sel.getRangeAt(0);
          let start = resolveOffset(range.startContainer, range.startOffset);
          let end = resolveOffset(range.endContainer, range.endOffset);
          if (start === null || end === null) return;
          if (start > end) [start, end] = [end, start];
          // bỏ khoảng trắng đầu/cuối
          while (start < end && isSpace(text[start])) start++;
          while (end > start && isSpace(text[end - 1])) end--;
          if (start >= end) return setToolbar(null);
          showToolbarForRange(start, end, range.getBoundingClientRect());
          return;
        }

        // Click (không kéo) vào chỗ đã highlight -> mở popup để đổi màu / bỏ
        const span = (event.target as HTMLElement).closest('[data-ann]') as HTMLElement | null;
        const ann = span ? highlights.find((h) => h.clientId === span.dataset.ann) : undefined;
        if (span && ann) {
          showToolbarForRange(ann.startOffset, ann.endOffset, span.getBoundingClientRect());
        } else {
          setToolbar(null);
        }
      }, 0);
    },
    [highlights, resolveOffset, showToolbarForRange, text],
  );

  // Bấm ra ngoài vùng nội dung -> đóng popup
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      if (outerRef.current && !outerRef.current.contains(e.target as Node)) setToolbar(null);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, []);

  // Đổi part -> đóng popup
  useEffect(() => {
    setToolbar(null);
  }, [pid]);

  return (
    <div
      ref={outerRef}
      className={`relative ${className ?? ''}`}
      onMouseUp={handleMouseUp}
      // Chữ nằm trong <label> (đáp án A/B/C/D): kéo bôi đen hoặc bấm vào chỗ đã highlight thì KHÔNG được chọn nhầm đáp án
      onClick={(event) => {
        const sel = window.getSelection();
        const draggedSelection = !!sel && !sel.isCollapsed && !!textRef.current?.contains(sel.anchorNode);
        const clickedHighlight = !!(event.target as HTMLElement).closest('[data-ann]');
        if (draggedSelection || clickedHighlight) event.preventDefault();
      }}
    >
      {/* Nội dung chữ: mỗi đoạn là 1 span mang data-start để đổi DOM <-> offset */}
      <div ref={textRef} className="whitespace-pre-line leading-relaxed">
        {segments.map((seg) => (
          <span
            key={seg.start}
            data-start={seg.start}
            data-ann={seg.annId ?? undefined}
            style={seg.color ? { backgroundColor: seg.color, cursor: 'pointer' } : undefined}
          >
            {text.slice(seg.start, seg.end)}
          </span>
        ))}
      </div>

      {/* Popup chọn màu giống Word */}
      {toolbar && (
        <div
          data-annotation-ui
          role="toolbar"
          aria-label="Highlight color"
          className="absolute z-30 flex items-center gap-1.5 rounded-md border border-gray-200 bg-white px-2 py-1.5 shadow-lg"
          style={{ left: toolbar.x, top: toolbar.y, width: TOOLBAR_WIDTH }}
          // giữ nguyên vùng chọn khi bấm nút
          onMouseDown={(e) => e.preventDefault()}
          onPointerDown={(e) => e.stopPropagation()}
        >
          {COLORS.map((c) => (
            <button
              key={c.value}
              type="button"
              title={c.label}
              aria-label={c.label}
              onClick={() => applyColor(c.value)}
              className="h-6 w-6 rounded-full border border-black/10 transition-transform hover:scale-110"
              style={{ backgroundColor: c.value }}
            />
          ))}
          <button
            type="button"
            title="No highlight"
            aria-label="No highlight"
            onClick={() => applyColor(null)}
            className="relative ml-0.5 h-6 w-6 rounded-full border border-gray-300 bg-white hover:scale-110"
          >
            <span className="absolute left-1/2 top-1/2 h-[2px] w-5 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-red-500" />
          </button>
        </div>
      )}
    </div>
  );
}
