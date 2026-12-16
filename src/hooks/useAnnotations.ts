import { useCallback, useEffect, useState } from 'react';
import annotationService from '@/services/annotationService';
import type { AnnotationItem, AnnotationPayload, AnnotationType } from '@/type/annotation';

export const makeClientId = () =>
  `a-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

const toNum = (v: unknown): number | null => {
  if (v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

/**
 * Quản lý annotation (highlight + sticky note) của cả bài thi, mỗi annotation gắn với partId.
 * - Tải lại annotation đã lưu khi vào bài (resume)
 * - isLoaded = true khi đã tải xong: chỉ khi đó mới được gửi annotations trong autosave
 *   (nếu gửi sớm, danh sách rỗng sẽ xoá mất annotation đã lưu trên server)
 */
export function useAnnotations(attemptId: number | string | null) {
  const [annotations, setAnnotations] = useState<AnnotationItem[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    if (!attemptId) return;
    let cancelled = false;

    annotationService
      .list(attemptId)
      .then((res: any) => {
        if (cancelled) return;
        const rows: any[] = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
        setAnnotations(
          rows.map(
            (r): AnnotationItem => ({
              clientId: `srv-${r.id}`,
              partId: String(r.partId),
              zone: typeof r.zone === 'string' && r.zone ? r.zone : 'main',
              type: r.type === 'NOTE' ? 'NOTE' : 'HIGHLIGHT',
              startOffset: Number(r.startOffset) || 0,
              endOffset: Number(r.endOffset) || 0,
              selectedText: r.selectedText ?? '',
              noteText: r.noteText ?? null,
              color: r.color ?? null,
              startX: toNum(r.startX),
              startY: toNum(r.startY),
              endX: toNum(r.endX),
              endY: toNum(r.endY),
            }),
          ),
        );
        setIsLoaded(true);
      })
      .catch((err) => {
        // Không đánh dấu loaded -> autosave sẽ không ghi đè annotation trên server
        console.error('Không tải được annotation:', err);
      });

    return () => {
      cancelled = true;
    };
  }, [attemptId]);

  const forPart = useCallback(
    (partId: string | number | undefined) => annotations.filter((a) => a.partId === String(partId)),
    [annotations],
  );

  const add = useCallback((item: AnnotationItem) => setAnnotations((prev) => [...prev, item]), []);

  const update = useCallback(
    (clientId: string, patch: Partial<AnnotationItem>) =>
      setAnnotations((prev) => prev.map((a) => (a.clientId === clientId ? { ...a, ...patch } : a))),
    [],
  );

  const remove = useCallback(
    (clientId: string) => setAnnotations((prev) => prev.filter((a) => a.clientId !== clientId)),
    [],
  );

  // Thay toàn bộ annotation CÙNG LOẠI và CÙNG VÙNG (zone) của 1 part, không đụng tới loại / vùng khác.
  // Nhờ vậy highlight ở đoạn văn, highlight ở câu hỏi và sticky note không ghi đè lẫn nhau.
  const replaceZone = useCallback(
    (partId: string | number, zone: string, type: AnnotationType, next: AnnotationItem[]) =>
      setAnnotations((prev) => [
        ...prev.filter((a) => !(a.partId === String(partId) && a.zone === zone && a.type === type)),
        ...next.filter((a) => a.type === type),
      ]),
    [],
  );

  // Props sẵn cho <AnnotatableText {...textProps(part.id, zone)} text="..." />
  const textProps = (partId: string | number | undefined, zone = 'main') => {
    const pid = String(partId);
    return {
      partId: pid,
      zone,
      annotations: annotations.filter((a) => a.partId === pid && a.zone === zone && a.type === 'HIGHLIGHT'),
      onReplace: (next: AnnotationItem[]) => replaceZone(pid, zone, 'HIGHLIGHT', next),
    };
  };

  // Props sẵn cho <StickyNoteLayer {...noteProps(part.id, zone)}>...</StickyNoteLayer>
  const noteProps = (partId: string | number | undefined, zone = 'main') => {
    const pid = String(partId);
    return {
      partId: pid,
      zone,
      annotations: annotations.filter((a) => a.partId === pid && a.zone === zone && a.type === 'NOTE'),
      onAdd: add,
      onUpdate: update,
      onRemove: remove,
    };
  };

  const toPayload = useCallback(
    (): AnnotationPayload[] => annotations.map(({ clientId: _clientId, ...rest }) => rest),
    [annotations],
  );

  return { annotations, isLoaded, forPart, add, update, remove, replaceZone, textProps, noteProps, toPayload };
}

export type AnnotationsApi = ReturnType<typeof useAnnotations>;
