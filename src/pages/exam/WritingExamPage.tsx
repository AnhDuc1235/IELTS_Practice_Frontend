import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, useLocation } from 'react-router-dom';
import { useExamAutosave } from '@/hooks/useExamAutosave';
import attemptService from '@/services/attemptService';
import AnnotatableText from '@/components/exam/AnnotatableText';
import StickyNoteLayer from '@/components/exam/StickyNoteLayer';
import { useAnnotations } from '@/hooks/useAnnotations';
import { normalizeTimeLimitSeconds } from '@/utils/timeLimit';

const formatTimer = (seconds: number) => {
  const hours = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

const countWords = (text: string) => {
  return text.trim().split(/\s+/).filter(Boolean).length;
};

export default function WritingExamPage() {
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
  const [activeTaskIndex, setActiveTaskIndex] = useState(0);
  const [essays, setEssays] = useState<{ 0: string; 1: string }>({ 0: '', 1: '' });
  const [questionIds, setQuestionIds] = useState<{ 0: number; 1: number }>({ 0: 1, 1: 2 });
  const [timeLeft, setTimeLeft] = useState(3600);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Highlight + sticky note trên đề bài (gắn với partId), được lưu cùng autosave
  const annotationsApi = useAnnotations(attemptId);

  const { save, disable } = useExamAutosave(attemptId, () => ({
    timeSpentSeconds: elapsedSeconds,
    currentPartNo: activeTaskIndex + 1,
    answers: [
      { questionId: questionIds[0], answerText: essays[0] },
      { questionId: questionIds[1], answerText: essays[1] },
    ],
    ...(annotationsApi.isLoaded ? { annotations: annotationsApi.toPayload() } : {}),
  }));

  // 1. Khởi tạo đề thi từ API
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
        setActiveTaskIndex(Math.max(0, (d.currentPartNo ?? 1) - 1));

        // Lấy ID câu hỏi từ Part 1 & Part 2
        const p1 = testData?.parts?.[0];
        const p2 = testData?.parts?.[1];
        const qId1 = p1?.questionGroups?.[0]?.questions?.[0]?.id || 1;
        const qId2 = p2?.questionGroups?.[0]?.questions?.[0]?.id || 2;
        setQuestionIds({ 0: qId1, 1: qId2 });

        // Khôi phục câu trả lời đã lưu nếu có
        const saved = contentRes.data?.savedAnswers || contentRes.savedAnswers;
        if (Array.isArray(saved)) {
          const restored = { 0: '', 1: '' };
          saved.forEach((item: any) => {
            if (Number(item.questionId) === Number(qId1)) restored[0] = item.answerText;
            if (Number(item.questionId) === Number(qId2)) restored[1] = item.answerText;
          });
          setEssays(restored);
        }
      } catch (err) {
        console.error('Lỗi tải đề thi Writing:', err);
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

  // 3. Nộp bài thi
  const handleSubmit = async () => {
    if (!attemptId || isSubmitting) return;
    if (!window.confirm('Bạn có chắc chắn muốn nộp bài thi Writing?')) return;

    setIsSubmitting(true);
    try {
      const answers = [
        { questionId: questionIds[0], answerText: essays[0] },
        { questionId: questionIds[1], answerText: essays[1] },
      ];

      // Lưu lần cuối (kể cả highlight/note) trước khi nộp, vì autosave sẽ bị tắt sau khi nộp
      await save();
      const res: any = await attemptService.submitAttempt(attemptId, {
        timeSpentSeconds: elapsedSeconds,
        answers,
      });
      disable();

      const finalId = res.data?.attemptId || res.attemptId || attemptId;
      navigate(`/exam/writing/result/${finalId}`);
    } catch (err) {
      console.error('Lỗi nộp bài Writing:', err);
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
        Đang tải đề thi Writing...
      </div>
    );
  }

  const parts = test.parts || [];
  const currentPart = parts[activeTaskIndex] || parts[0];
  const currentGroup = currentPart?.questionGroups?.[0];
  const currentQuestion = currentGroup?.questions?.[0];

  const minWords = activeTaskIndex === 0 ? 150 : 250;
  const wordCount = countWords(essays[activeTaskIndex as 0 | 1]);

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
            IELTS Academic · Writing · 2 bài viết ·{' '}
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

      {/* Main layout */}
      <div className="flex-1 max-w-[1400px] w-full mx-auto p-6 flex flex-col gap-5">
        {/* Tabs Task 1 / Task 2 */}
        <div className="flex border rounded-lg bg-gray-100 overflow-hidden">
          <button
            onClick={() => setActiveTaskIndex(0)}
            className={`flex-1 py-3 px-4 text-center text-sm font-bold border-r ${activeTaskIndex === 0 ? 'bg-[#062962] text-white' : 'text-gray-700 hover:bg-gray-200'
              }`}
          >
            Task 1 · Report (Tối thiểu 150 từ)
          </button>
          <button
            onClick={() => setActiveTaskIndex(1)}
            className={`flex-1 py-3 px-4 text-center text-sm font-bold ${activeTaskIndex === 1 ? 'bg-[#062962] text-white' : 'text-gray-700 hover:bg-gray-200'
              }`}
          >
            Task 2 · Essay (Tối thiểu 250 từ)
          </button>
        </div>

        {/* 2 cột: Đề bài & Khu vực viết bài */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 min-h-[550px]">
          {/* Cột trái: Đề bài */}
          <StickyNoteLayer
            key={currentPart?.id}
            className="border rounded-lg p-6 bg-gray-50 flex flex-col gap-4 overflow-y-auto max-h-[70vh]"
            {...annotationsApi.noteProps(currentPart?.id)}
          >
            <div className="p-3 bg-blue-50 border border-blue-200 rounded text-xs text-[#062962] font-semibold">
              {currentGroup?.instruction || (activeTaskIndex === 0 ? 'You should spend about 20 minutes on this task.' : 'You should spend about 40 minutes on this task.')}
            </div>

            <AnnotatableText
              key={currentPart?.id}
              className="text-sm font-semibold text-gray-800"
              {...annotationsApi.textProps(currentPart?.id)}
              text={currentQuestion?.content || currentPart?.title || ''}
            />

            {/* Ảnh minh họa nếu có */}
            {currentPart?.imageUrl && (
              <img
                src={currentPart.imageUrl}
                alt="Task graphic"
                className="w-full max-h-80 object-contain rounded border bg-white p-2"
              />
            )}

            <p className="text-xs text-gray-500 mt-auto pt-4 border-t border-dashed">
              Viết ít nhất {minWords} từ.
            </p>
          </StickyNoteLayer>

          {/* Cột phải: Khung làm bài */}
          <div className="border rounded-lg p-6 bg-white flex flex-col gap-3">
            <div className="flex justify-between items-center text-xs pb-2 border-b">
              <span className="font-semibold text-gray-700">Bài làm của bạn</span>
              <span className={`font-bold px-2.5 py-1 rounded ${wordCount >= minWords ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                {wordCount} từ (Yêu cầu: ≥ {minWords})
              </span>
            </div>

            <textarea
              value={essays[activeTaskIndex as 0 | 1]}
              onChange={(e) => setEssays((prev) => ({ ...prev, [activeTaskIndex]: e.target.value }))}
              placeholder="Bắt đầu viết bài luận tại đây..."
              className="w-full flex-1 min-h-[420px] p-4 text-sm leading-relaxed border rounded-lg outline-none focus:border-[#062962] resize-none"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
