import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, useLocation } from 'react-router-dom';
import { useExamAutosave } from '@/hooks/useExamAutosave';
import attemptService from '@/services/attemptService';
import AnnotatableText from '@/components/exam/AnnotatableText';
import StickyNoteLayer from '@/components/exam/StickyNoteLayer';
import { useAnnotations } from '@/hooks/useAnnotations';
import { normalizeTimeLimitSeconds } from '@/utils/timeLimit';

const sanitizeText = (text: string) => {
  if (!text) return '';
  return text.replace(/\[[^\]]*\]/g, '................');
};

const formatTimer = (seconds: number) => {
  const hours = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

export default function ListeningExamPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const testId = searchParams.get('testId');
  const routeTimeLimit = location.state?.timeLimitSeconds;
  const timeLimitSeconds = routeTimeLimit === undefined
    ? undefined
    : normalizeTimeLimitSeconds(routeTimeLimit);
  

  const [attemptId, setAttemptId] = useState<number | string | null>(null);
  const [test, setTest] = useState<any>(null);
  const [activePartIndex, setActivePartIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [timeLeft, setTimeLeft] = useState(1800);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Highlight + sticky note (gắn với partId), được lưu cùng autosave
  const annotationsApi = useAnnotations(attemptId);

  // AutoSave
  const { save, disable } = useExamAutosave(attemptId, () => ({
    timeSpentSeconds: elapsedSeconds,
    currentPartNo: activePartIndex + 1,
    answers: Object.entries(answers).map(([qId, val]) => ({ questionId: qId, answerText: val })),
    ...(annotationsApi.isLoaded ? { annotations: annotationsApi.toPayload() } : {}),
  }));

  // 1. Khởi tạo bài thi từ API
  useEffect(() => {
    if (!testId) {
      alert('Không tìm thấy mã đề thi!');
      navigate('/tests');
      return;
    }

    const initExam = async () => {
      try {
        const startOptions = {
          testId,
          ...(timeLimitSeconds === undefined
            ? {}
            : timeLimitSeconds === null
              ? { customDurationMinutes: null }
              : { customDurationMinutes: Math.ceil(timeLimitSeconds / 60) }),
        };
        const startRes: any = await attemptService.startAttempt(startOptions);
        const startData = startRes.data ?? startRes;
        const currentAttemptId = startData.attemptId;
        setAttemptId(currentAttemptId);

        const contentRes: any = await attemptService.getExamContent(currentAttemptId);
        const d = contentRes.data ?? contentRes;
        const testData = contentRes.data?.test || contentRes.test;
        const durationMinutes = startData.durationMinutes ?? null;
        setTest({ ...testData, durationMinutes });
        setElapsedSeconds(d.timeSpentSeconds ?? 0);
        if (durationMinutes === null) {
          setTimeLeft(0);
        } else {
          const durationSeconds = durationMinutes * 60;
          setTimeLeft(Math.max(0, durationSeconds - (d.timeSpentSeconds ?? 0)));
        }
        setActivePartIndex(Math.max(0, (d.currentPartNo ?? 1) - 1));

        const saved = contentRes.data?.savedAnswers || contentRes.savedAnswers;
        if (Array.isArray(saved)) {
          const restoredAnswers: Record<number, string> = {};
          saved.forEach((item: any) => {
            restoredAnswers[item.questionId] = item.answerText;
          });
          setAnswers(restoredAnswers);
        }
      } catch (err) {
        console.error('Lỗi tải đề thi:', err);
        alert('Không thể tải đề thi. Vui lòng thử lại!');
      }
    };

    initExam();
  }, [testId, navigate, timeLimitSeconds]);

  // 2. Track elapsed time and count down when a limit is set
  useEffect(() => {
    if (!attemptId) return;
    const timer = setInterval(() => setElapsedSeconds((seconds) => seconds + 1), 1000);
    return () => clearInterval(timer);
  }, [attemptId]);

  useEffect(() => {
    if (!attemptId || !test || test.durationMinutes == null || timeLeft <= 0) return;
    const timer = setInterval(() => setTimeLeft((seconds) => Math.max(0, seconds - 1)), 1000);
    return () => clearInterval(timer);
  }, [attemptId, timeLeft, test?.durationMinutes]);

  // 3. Xử lý câu trả lời
  const handleAnswerChange = (questionId: number, value: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  // 4. Nộp bài thi
  const handleSubmit = async () => {
    if (!attemptId || isSubmitting) return;
    if (!window.confirm('Bạn có chắc chắn muốn nộp bài thi Listening?')) return;

    setIsSubmitting(true);
    try {
      const answerList = Object.entries(answers).map(([qId, val]) => ({
        questionId: Number(qId),
        answerText: val,
      }));

      // Lưu lần cuối (kể cả highlight/note) trước khi nộp, vì autosave sẽ bị tắt sau khi nộp
      await save();
      const res: any = await attemptService.submitAttempt(attemptId, {
        timeSpentSeconds: elapsedSeconds,
        answers: answerList,
      });
      disable();

      const finalId = res.data?.attemptId || res.attemptId || attemptId;
      navigate(`/exam/listening/result/${finalId}`);
    } catch (err) {
      console.error('Lỗi nộp bài:', err);
      alert('Nộp bài thất bại. Vui lòng thử lại!');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleExit = async () => {
    if (window.confirm('Bạn có chắc chắn muốn thoát bài thi?')) {
      await save();
      navigate('/tests');
    }
  };

  if (!test) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-gray-500">
        Đang tải đề thi Listening...
      </div>
    );
  }

  const parts = test.parts || [];
  const currentPart = parts[activePartIndex] || parts[0];

  // Danh sách toàn bộ câu hỏi để hiển thị bảng câu hỏi bên phải
  const allQuestions = parts.flatMap((p: any, pIdx: number) =>
    p.questionGroups?.flatMap((g: any) =>
      g.questions?.map((q: any) => ({
        id: q.id,
        questionNo: q.questionNo,
        partIndex: pIdx,
      })) || []
    ) || []
  );

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Loading Overlay khi nộp bài */}
      {isSubmitting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-white border rounded-lg p-6 max-w-sm w-full flex flex-col items-center gap-3">
            <div className="w-10 h-10 border-4 border-[#062962] border-t-transparent rounded-full animate-spin" />
            <h3 className="font-semibold text-base text-gray-800">Đang nộp bài và chấm điểm...</h3>
          </div>
        </div>
      )}

      {/* Header thanh điều hướng */}
      <header className="border-b px-6 py-4 flex items-center justify-between sticky top-0 bg-white z-20">
        <div>
          <h1 className="text-xl font-bold text-gray-900">{test.title}</h1>
          <p className="text-xs text-gray-500">
            IELTS Academic · Listening · 40 câu hỏi ·{' '}
            {test.durationMinutes == null
              ? 'Không giới hạn'
              : formatTimer(test.durationMinutes * 60)}
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-xl font-bold text-[#062962] tabular-nums">
            {test.durationMinutes == null ? 'Không giới hạn' : formatTimer(timeLeft)}
          </div>
          <button
            onClick={handleExit}
            className="px-3.5 py-1.5 border border-gray-300 rounded text-xs font-semibold text-gray-700 hover:bg-gray-100"
          >
            Thoát bài thi
          </button>
          <button
            onClick={handleSubmit}
            className="px-4 py-1.5 bg-[#062962] text-white rounded text-xs font-semibold hover:bg-[#093a85]"
          >
            Nộp bài
          </button>
        </div>
      </header>

      {/* Nội dung bài thi */}
      <div className="flex-1 max-w-[1400px] w-full mx-auto p-6 grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-6">
        <main className="border rounded-lg bg-white overflow-hidden flex flex-col">
          {/* Tabs chuyển Part */}
          <div className="flex border-b bg-gray-100">
            {parts.map((part: any, idx: number) => (
              <button
                key={part.id || idx}
                onClick={() => setActivePartIndex(idx)}
                className={`flex-1 py-3 px-4 text-center text-sm font-bold border-r last:border-r-0 ${activePartIndex === idx
                    ? 'bg-[#062962] text-white'
                    : 'text-gray-700 hover:bg-gray-200'
                  }`}
              >
                Part {part.partNo || idx + 1}
              </button>
            ))}
          </div>

          {/* Sticky note bao quanh toàn bộ part (audio, hướng dẫn, đoạn trích, câu hỏi) -> part không có chữ vẫn ghi chú được */}
          <StickyNoteLayer
            key={currentPart?.id}
            className="p-6 flex flex-col gap-5"
            {...annotationsApi.noteProps(currentPart?.id)}
          >
            {/* Audio phát bài nghe */}
            {currentPart?.audioUrl && (
              <audio controls src={currentPart.audioUrl} className="w-full" />
            )}

            {/* Hướng dẫn phần thi */}
            {currentPart?.instruction && (
              <div className="p-3 bg-blue-50 border border-blue-200 rounded text-xs text-[#062962] font-semibold">
                {sanitizeText(currentPart.instruction)}
              </div>
            )}

            {/* Nội dung bài đọc/đoạn trích */}
            {currentPart?.content && (
              <div className="p-4 bg-gray-50 border rounded text-sm text-gray-800">
                <AnnotatableText
                  key={currentPart.id}
                  {...annotationsApi.textProps(currentPart.id)}
                  text={sanitizeText(currentPart.content)}
                />
              </div>
            )}

            {/* Danh sách nhóm câu hỏi */}
            {currentPart?.questionGroups?.map((group: any) => {
              const isChoice = (group.questionType || '').toUpperCase().includes('CHOICE') || (group.questionType || '').toUpperCase().includes('MCQ');

              return (
                <div key={group.id} className="border rounded-lg p-5 bg-[#fafbfc] flex flex-col gap-4">
                  {group.instruction && (
                    <div className="text-xs font-bold text-gray-600 uppercase border-b pb-2">
                      <AnnotatableText
                        {...annotationsApi.textProps(currentPart?.id, `g-${group.id}`)}
                        text={sanitizeText(group.instruction)}
                      />
                    </div>
                  )}

                  {group.sharedContent && (
                    <div className="p-3 bg-white border rounded text-xs text-gray-700 whitespace-pre-line">
                      {sanitizeText(group.sharedContent)}
                    </div>
                  )}

                  <div className="flex flex-col gap-4">
                    {group.questions?.map((q: any) => (
                      <div key={q.id} className="p-4 bg-white border rounded-lg flex flex-col gap-2.5">
                        <div className="flex gap-1 text-sm font-semibold text-gray-900">
                          <span className="shrink-0">Câu {q.questionNo}.</span>
                          <AnnotatableText
                            className="min-w-0"
                            {...annotationsApi.textProps(currentPart?.id, `q-${q.id}`)}
                            text={sanitizeText(q.content)}
                          />
                        </div>

                        {/* Trắc nghiệm */}
                        {isChoice && q.options && q.options.length > 0 ? (
                          <div className="grid grid-cols-1 gap-2 pt-1">
                            {q.options.map((opt: any) => (
                              <label
                                key={opt.label}
                                className={`flex items-center gap-2 p-2.5 border rounded cursor-pointer text-xs ${answers[q.id] === opt.label
                                    ? 'bg-blue-50 border-[#062962] font-semibold text-[#062962]'
                                    : 'border-gray-200 hover:bg-gray-50 text-gray-700'
                                  }`}
                              >
                                <input
                                  type="radio"
                                  name={`question-${q.id}`}
                                  checked={answers[q.id] === opt.label}
                                  onChange={() => handleAnswerChange(q.id, opt.label)}
                                  className="accent-[#062962]"
                                />
                                <span className="flex min-w-0 gap-1">
                                  <b className="shrink-0">{opt.label}.</b>
                                  <AnnotatableText
                                    className="min-w-0"
                                    {...annotationsApi.textProps(currentPart?.id, `o-${opt.id ?? `${q.id}-${opt.label}`}`)}
                                    text={opt.content || ''}
                                  />
                                </span>
                              </label>
                            ))}
                          </div>
                        ) : (
                          /* Điền từ */
                          <input
                            type="text"
                            value={answers[q.id] || ''}
                            onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                            placeholder="Nhập đáp án của bạn..."
                            className="w-full max-w-sm px-3 py-2 border rounded text-sm outline-none focus:border-[#062962]"
                          />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </StickyNoteLayer>
        </main>

        {/* Sidebar phải: Đồng hồ & Bảng câu hỏi */}
        <aside className="border rounded-lg bg-white p-5 flex flex-col gap-4 h-fit sticky top-24">
          <div className="text-center pb-3 border-b">
            <span className="text-xs text-gray-500">
              {test.durationMinutes == null ? 'Thời gian' : 'Thời gian còn lại'}
            </span>
            <div className="text-2xl font-bold text-[#062962]">
              {test.durationMinutes == null ? 'Không giới hạn' : formatTimer(timeLeft)}
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center text-xs font-bold text-gray-700 mb-3">
              <span>Bảng câu hỏi</span>
              <span>{Object.values(answers).filter(Boolean).length}/{allQuestions.length} câu</span>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {allQuestions.map((q: any) => {
                const isAnswered = Boolean(answers[q.id]?.trim());
                return (
                  <button
                    key={q.id}
                    onClick={() => setActivePartIndex(q.partIndex)}
                    className={`h-8 rounded text-xs font-semibold border ${isAnswered
                        ? 'bg-[#062962] text-white border-[#062962]'
                        : 'border-gray-200 text-gray-700 hover:bg-gray-100'
                      }`}
                  >
                    {q.questionNo}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            onClick={handleSubmit}
            className="w-full py-2.5 bg-[#062962] text-white text-sm font-semibold rounded hover:bg-[#093a85]"
          >
            Nộp bài thi
          </button>
        </aside>
      </div>
    </div>
  );
}
