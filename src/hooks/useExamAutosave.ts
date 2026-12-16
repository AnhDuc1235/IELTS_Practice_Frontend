import { useCallback, useEffect, useRef } from 'react';
import attemptService from '@/services/attemptService';
import { getCookie } from '@/utils/cookies';
import type { AnnotationPayload } from '@/type/annotation';

export type ExamSavePayload = {
  timeSpentSeconds: number;
  currentPartNo: number;
  answers: { questionId: number | string; answerText?: string | null; audioUrl?: string | null; transcript?: string | null }[];
  // Chỉ gửi khi đã tải xong annotation (server thay thế toàn bộ danh sách). Bỏ trống = server không đụng tới.
  annotations?: AnnotationPayload[];
};

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001';
const AUTOSAVE_INTERVAL_MS = 30_000;

/**
 * Autosave cho các trang làm bài (Reading / Listening / Writing / Speaking).
 * - Lưu định kỳ mỗi 30s
 * - Lưu khi tab bị ẩn / đóng / reload (fetch keepalive - axios không chạy được lúc unload)
 * - Lưu khi component unmount (bấm Back, đổi route bằng navigate)
 * - Trả về hàm save() để gọi thủ công (VD: await save() trước khi navigate trong handleExit)
 *
 * Gọi disable() ngay sau khi nộp bài thành công để không lưu vào attempt đã GRADED.
 */
export function useExamAutosave(attemptId: number | string | null, buildPayload: () => ExamSavePayload) {
  const buildRef = useRef(buildPayload);
  buildRef.current = buildPayload;
  const enabledRef = useRef(true);

  const disable = useCallback(() => {
    enabledRef.current = false;
  }, []);

  // Lưu bằng axios (dùng khi trang vẫn còn sống)
  const save = useCallback(async () => {
    if (!attemptId || !enabledRef.current) return;
    try {
      await attemptService.saveProgress(attemptId, buildRef.current());
    } catch (err) {
      console.error('Autosave thất bại:', err);
    }
  }, [attemptId]);

  // Lưu "bắn rồi quên" - vẫn được gửi đi kể cả khi trang đang bị đóng
  const flush = useCallback(() => {
    if (!attemptId || !enabledRef.current) return;
    const token = getCookie('accessToken') || localStorage.getItem('accessToken');
    fetch(`${API_BASE}/attempts/${attemptId}/save`, {
      method: 'POST',
      keepalive: true,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(buildRef.current()),
    }).catch(() => {});
  }, [attemptId]);

  // Lưu định kỳ
  useEffect(() => {
    if (!attemptId) return;
    const t = setInterval(save, AUTOSAVE_INTERVAL_MS);
    return () => clearInterval(t);
  }, [attemptId, save]);

  // Đóng tab / reload / chuyển sang app khác / rời trang trong SPA
  useEffect(() => {
    if (!attemptId) return;
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', onVisibility);
      flush(); // unmount (Back, navigate sang trang khác)
    };
  }, [attemptId, flush]);

  return { save, disable };
}
