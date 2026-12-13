import httpRequest from '@/utils/httpRequest';

// Service phòng thi & làm bài theo api.md & tài_liệu_tích_hợp.md
const startInFlight = new Map<string, Promise<any>>();

const attemptService = {
  // Bắt đầu làm bài thi (POST /attempts) - hỗ trợ { restart: true } để làm mới từ đầu.
  // Các lời gọi giống hệt nhau đang chạy dở (React StrictMode chạy effect 2 lần) dùng chung 1 request,
  // tránh tạo 2 attempt cho cùng một lần vào thi.
  startAttempt: (data: { testId: number | string; mode?: string; customDurationMinutes?: number | null; restart?: boolean }) => {
    const key = JSON.stringify(data);
    const running = startInFlight.get(key);
    if (running) return running;

    const request = httpRequest.post('/attempts', data).finally(() => startInFlight.delete(key));
    startInFlight.set(key, request);
    return request;
  },

  // Kiểm tra danh sách tiến trình dở dang (GET /attempts/saved-progress?testId=...)
  getSavedProgress: (testId: string | number) =>
    httpRequest.get('/attempts/saved-progress', { params: { testId } }),

  // Đặt lại bài thi đang làm dở về ban đầu (POST /attempts/:id/reset)
  resetAttempt: (id: string | number) =>
    httpRequest.post(`/attempts/${id}/reset`),

  // Autosave lưu bài thi dở dang (POST /attempts/:id/save)
  saveProgress: (id: string | number, data: { timeSpentSeconds?: number; currentPartNo?: number; answers: any[] }) =>
    httpRequest.post(`/attempts/${id}/save`, data),

  // Lấy đề thi để làm bài (GET /attempts/:id/take)
  getExamContent: (id: string | number) =>
    httpRequest.get(`/attempts/${id}/take`),

  // Nộp bài thi & nhận kết quả chấm điểm (POST /attempts/:id/submit)
  submitAttempt: (id: string | number, data: { timeSpentSeconds?: number; answers: any[] }) =>
    httpRequest.post(`/attempts/${id}/submit`, data),

  // Lấy kết quả thi tổng quan (GET /attempts/:id/result)
  getResult: (id: string | number) =>
    httpRequest.get(`/attempts/${id}/result`),

  // Xem lại bài thi chi tiết (GET /attempts/:id/review)
  getReview: (id: string | number) =>
    httpRequest.get(`/attempts/${id}/review`),

  // Lịch sử làm bài (GET /attempts/history)
  getHistory: (params?: { page?: number; limit?: number }) =>
    httpRequest.get('/attempts/history', { params }),

  // Bài thi hoàn thành gần nhất (GET /attempts/recent)
  getRecent: () =>
    httpRequest.get('/attempts/recent'),

  // Tải file media lên server (POST /upload) theo api.md
  uploadMedia: (file: Blob | File, filename = 'recording.webm') => {
    const formData = new FormData();
    formData.append('file', file, filename);
    return httpRequest.post('/upload', formData, {
      headers: { 'Content-Type': undefined },
    });
  },

  // Tải audio lên và nhận văn bản Speech-to-Text trực tiếp bằng Gemini
  transcribeSpeech: (file: Blob | File, filename = 'recording.webm') => {
    const formData = new FormData();
    formData.append('file', file, filename);
    return httpRequest.post('/speech/transcribe', formData, {
      headers: { 'Content-Type': undefined },
    });
  },
};

export { attemptService };
export default attemptService;
