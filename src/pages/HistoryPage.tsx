import { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, Clock3 } from 'lucide-react';
import { Link } from 'react-router-dom';
import attemptService from '@/services/attemptService';

type AttemptHistoryItem = {
  id?: number | string;
  testId?: number | string;
  status?: string;
  title?: string;
  testTitle?: string;
  examTitle?: string;
  skill?: string;
  durationMinutes?: number;
  timeSpentSeconds?: number;
  score?: number | string;
  bandScore?: number | string;
  overallBand?: number | string;
  correctAnswers?: number;
  totalQuestions?: number;
  startedAt?: string;
  submittedAt?: string;
  completedAt?: string;
  createdAt?: string;
  test?: {
    title?: string;
    skill?: string;
  };
};

const formatTimer = (seconds: number) => {
  const hours = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  const formattedMinutes = mins.toString().padStart(2, '0');
  const formattedSeconds = secs.toString().padStart(2, '0');

  if (hours === 0) return `${formattedMinutes}:${formattedSeconds}`;

  return `${hours.toString().padStart(2, '0')}:${formattedMinutes}:${formattedSeconds}`;
};

export default function HistoryPage() {
  const [attempts, setAttempts] = useState<AttemptHistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  // Lấy lịch sử từ API (GET /attempts/history)
  useEffect(() => {
    let isCurrent = true;
    setIsLoading(true);
    setErrorMessage('');

    attemptService
      .getHistory()
      .then((res: any) => {
        if (!isCurrent) return;
        const data = Array.isArray(res) ? res : res?.data;
        if (Array.isArray(data)) {
          setAttempts(data);
        } else {
          setAttempts([]);
        }
      })
      .catch((err: any) => {
        if (!isCurrent) return;
        setAttempts([]);
        setErrorMessage(err?.response?.data?.message || err?.message || 'Không thể tải lịch sử làm bài.');
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, []);

  // Lọc bài thi đã hoàn thành
  const completedAttempts = attempts.filter((item) =>
    ['graded', 'submitted', 'completed'].includes((item.status || '').toLowerCase())
  );

  // Tổng thời gian luyện tập
  const totalPracticeMinutes = completedAttempts.reduce(
    (total, item) => total + (item.durationMinutes ?? 0),
    0
  );

  const practiceTime =
    totalPracticeMinutes >= 60
      ? `${Math.floor(totalPracticeMinutes / 60)} giờ ${totalPracticeMinutes % 60} phút`
      : `${totalPracticeMinutes} phút`;

  // Helper định dạng tiêu đề, kỹ năng, trạng thái
  const getTitle = (item: AttemptHistoryItem) => item.test?.title || item.testTitle || 'Bài thi IELTS';

  const getSkill = (item: AttemptHistoryItem) => item.test?.skill || item.skill || 'IELTS';

  const getScoreText = (item: AttemptHistoryItem) => {
    const band = item.bandScore ?? item.overallBand;
    if (band != null && band !== '') return `Band ${band}`;
    return 'Chưa có điểm';
  };

  const formatDate = (item: AttemptHistoryItem) => {
    const val = item.submittedAt || item.startedAt;
    if (!val) return 'Chưa có thời gian';
    return new Date(val).toLocaleString('vi-VN');
  };

  const getStatusLabel = (status: string) => {
  switch (status) {
    case 'in_progress':
      return 'Đang làm';
    case 'graded':
    case 'submitted':
      return 'Đã hoàn thành';
    default:
      return 'Hủy bỏ';
  }
};

  // Xác định đường dẫn vào lại phòng thi hoặc xem kết quả
  const getActionUrl = (item: AttemptHistoryItem) => {
    let attemptId = item.id;
    if (attemptId === undefined || attemptId === null || attemptId === '') return '/tests';

    const isInProgress = (item.status || '').toLowerCase() === 'in_progress';
    const skill = (item.skill || item.test?.skill || '').toLowerCase();

    if (isInProgress) {
      attemptId = item.testId
      if (skill === 'listening') return `/exam/listening?testId=${attemptId}`;
      if (skill === 'speaking') return `/exam/speaking?testId=${attemptId}`;
      if (skill === 'writing') return `/exam/writing?testId=${attemptId}`;
      return `/exam/reading?testId=${attemptId}`;
    }

    if (skill === 'listening') return `/exam/listening/result/${attemptId}`;
    if (skill === 'speaking') return `/exam/speaking/result/${attemptId}`;
    if (skill === 'writing') return `/exam/writing/result/${attemptId}`;
    return `/result/${attemptId}`;
  };

  return (
    <div className="min-h-[70vh] bg-gray-50 text-gray-800">
      <div className="mx-auto max-w-6xl px-4 py-5 md:py-8">
        <div className="space-y-5">
          {/* Tiêu đề và thống kê */}
          <section className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-7">
            <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
              <div>
                <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">Lịch sử làm bài</h1>
                <p className="mt-2 text-sm text-gray-500 sm:text-base">
                  Theo dõi các bài thi đã làm và xem lại kết quả của từng lần luyện tập.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 md:w-[320px] md:shrink-0">
                <div>
                  <p className="text-xs text-gray-500 sm:text-sm">Số bài đã làm</p>
                  <p className="mt-1 text-xl font-bold text-[#062962] sm:text-2xl">{completedAttempts.length}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 sm:text-sm">Thời gian luyện</p>
                  <p className="mt-1 text-lg font-bold text-[#062962] sm:text-xl">{practiceTime}</p>
                </div>
              </div>
            </div>
          </section>

          {/* Danh sách bài thi */}
          <section className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5">
            <div className="mb-4 flex items-center gap-2 border-b border-gray-100 pb-4">
              <h2 className="text-lg font-bold text-gray-900">Kết quả các bài thi</h2>
              <span className="text-sm text-gray-500 font-normal">({attempts.length} bài thi)</span>
            </div>

            {/* Trạng thái tải dữ liệu */}
            {isLoading && <p className="mb-4 text-sm text-gray-500">Đang tải lịch sử làm bài...</p>}

            {/* Thông báo lỗi nếu có */}
            {errorMessage && !isLoading && (
              <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {errorMessage}
              </div>
            )}

            {/* Danh sách bài thi */}
            {!isLoading && attempts.length > 0 && (
              <div className="space-y-3">
                {attempts.map((attempt) => {
                  const status = (attempt.status || '').toLowerCase();
                  console.log('Attempt:', attempt, 'status:', status);
                  return (
                    <article
                      key={attempt.testId || attempt.id}
                      className="rounded-xl border border-gray-200 bg-gray-50 p-4 transition-colors hover:border-[#062962]/40 sm:p-5"
                    >
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        {/* Thông tin */}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-[#062962]">
                              {getSkill(attempt)}
                            </span>
                            <span
                              className={`text-xs font-semibold ${
                                status === 'in_progress' || status === 'abandoned' ? 'text-amber-600' : 'text-green-600'
                              }`}
                            >
                              {getStatusLabel(status)}
                            </span>
                          </div>

                          <h3 className="mt-3 text-base font-bold text-gray-900 sm:text-lg">
                            {getTitle(attempt)}
                          </h3>

                          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-gray-500">
                            <span className="inline-flex items-center gap-1.5">
                              <Clock3 size={15} />
                              {attempt.durationMinutes && attempt.timeSpentSeconds ? `${formatTimer(attempt.timeSpentSeconds)} / ${formatTimer(attempt.durationMinutes * 60)} phút` : 'Thời lượng: Không giới hạn'}
                            </span>
                            <span>{formatDate(attempt)}</span>
                          </div>
                        </div>

                        {/* Điểm số & Nút xem */}
                        <div className="flex items-center justify-between gap-4 border-t border-gray-100 pt-4 sm:shrink-0 sm:justify-end sm:border-0 sm:pt-0">
                          <div className="sm:text-right">
                            <p className="text-xs text-gray-500">Kết quả</p>
                            <p className="mt-1 text-xl font-bold text-[#062962]">{status === 'in_progress' ? 'Chưa có' : getScoreText(attempt)}</p>
                          </div>

                          <Link
                            to={getActionUrl(attempt)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 px-3 py-2.5 text-sm font-semibold text-[#062962] transition-colors hover:border-[#062962] hover:bg-blue-50"
                          >
                            {status !== 'in_progress' ? 'Xem kết quả' : 'Tiếp tục'}
                            <ArrowRight size={15} />
                          </Link>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}


            {/* Chưa có dữ liệu */}
            {!isLoading && attempts.length === 0 && !errorMessage && (
              <div className="px-5 py-10 text-center">
                <BookOpen size={32} className="mx-auto text-gray-300" />
                <h3 className="mt-4 text-lg font-semibold text-gray-800">Bạn chưa có lịch sử làm bài</h3>
                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-500">
                  Bắt đầu luyện tập với một đề thi để kết quả được lưu tại đây.
                </p>
                <Link
                  to="/tests"
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#062962] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#083884]"
                >
                  Khám phá đề thi
                  <ArrowRight size={16} />
                </Link>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
