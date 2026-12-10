import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {useExamAutosave} from '@/hooks/useExamAutosave';
import attemptService from '@/services/attemptService';

const sanitizeText = (text: string) => {
  if (!text) return '';
  return text.replace(/\[[^\]]*\]/g, '................');
};

const formatTimer = (seconds: number) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

export default function ReadingExamPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const testId = searchParams.get('testId');

  const [attemptId, setAttemptId] = useState<number | string | null>(null);
  const [test, setTest] = useState<any>(null);
  const [activePartIndex, setActivePartIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [timeLeft, setTimeLeft] = useState(3600);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // AutoSave
  const { save, disable } = useExamAutosave(attemptId, () => ({
  timeSpentSeconds: (test?.durationMinutes ?? 60) * 60 - timeLeft,
  currentPartNo: activePartIndex + 1,
  answers: Object.entries(answers).map(([qId, val]) => ({ questionId: qId, answerText: val })),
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
        const startRes: any = await attemptService.startAttempt({ testId });
        const currentAttemptId = startRes.data?.attemptId || startRes.attemptId;
        setAttemptId(currentAttemptId);

        const contentRes: any = await attemptService.getExamContent(currentAttemptId);
        const data = contentRes.data || contentRes;
        const testData = contentRes.data?.test || contentRes.test;
        setTest(testData);

        if (testData?.durationMinutes) {
          setTimeLeft(testData.durationMinutes * 60 - (data.timeSpentSeconds ?? 0));
        }
        setActivePartIndex(Math.max(0, (data.currentPartNo ?? 1) - 1));

        const saved = contentRes.data?.savedAnswers || contentRes.savedAnswers;
        if (Array.isArray(saved)) {
          const restoredAnswers: Record<number, string> = {};
          saved.forEach((item: any) => {
            restoredAnswers[item.questionId] = item.answerText;
          });
          setAnswers(restoredAnswers);
        }
      } catch (err) {
        console.error('Lỗi tải đề thi Reading:', err);
        alert('Không thể tải đề thi. Vui lòng thử lại!');
      }
    };

    initExam();
  }, [testId, navigate]);

  // 2. Đếm ngược thời gian
  useEffect(() => {
    if (!attemptId || timeLeft <= 0) return;
    const timer = setInterval(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearInterval(timer);
  }, [attemptId, timeLeft]);

  // 3. Xử lý câu trả lời
  const handleAnswerChange = (questionId: number, value: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  // 4. Nộp bài thi
  const handleSubmit = async () => {
    if (!attemptId || isSubmitting) return;
    if (!window.confirm('Bạn có chắc chắn muốn nộp bài thi Reading?')) return;

    setIsSubmitting(true);
    try {
      const answerList = Object.entries(answers).map(([qId, val]) => ({
        questionId: Number(qId),
        answerText: val,
      }));

      const totalSeconds = test?.durationMinutes ? test.durationMinutes * 60 : 3600;
      const res: any = await attemptService.submitAttempt(attemptId, {
        timeSpentSeconds: totalSeconds - timeLeft,
        answers: answerList,
      });
      disable();

      const finalId = res.data?.attemptId || res.attemptId || attemptId;
      navigate(`/result/${finalId}`);
    } catch (err) {
      console.error('Lỗi nộp bài:', err);
      alert('Nộp bài thất bại. Vui lòng thử lại!');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleExit = async () => {
    if (window.confirm('Bạn có chắc chắn muốn thoát bài thi?')) {
      const savePromise = save();
      disable();
      await savePromise;
      navigate('/tests');
    }
  };

  if (!test) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-gray-500">
        Đang tải đề thi Reading...
      </div>
    );
  }

  const parts = test.parts || [];
  const currentPart = parts[activePartIndex] || parts[0];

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
    <div className="min-h-screen bg-gray-50 flex flex-col">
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
          <p className="text-xs text-gray-500">IELTS Academic · Reading · {parts.length} Passages · 60 phút</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-xl font-bold text-[#062962] tabular-nums">
            {formatTimer(timeLeft)}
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
      <div className="flex-1 max-w-[1400px] w-full mx-auto p-6 grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-6">
        <main className="flex flex-col gap-4">
          {/* Tabs Passage */}
          <div className="flex border rounded-lg bg-white overflow-hidden">
            {parts.map((part: any, idx: number) => (
              <button
                key={part.id || idx}
                onClick={() => setActivePartIndex(idx)}
                className={`flex-1 py-3 px-4 text-center text-sm font-bold border-r last:border-r-0 ${
                  activePartIndex === idx
                    ? 'bg-[#062962] text-white'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                Passage {part.partNo || idx + 1}
              </button>
            ))}
          </div>

          {/* 2 cột: Bài đọc & Câu hỏi */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Cột trái: Nội dung bài đọc */}
            <div className="bg-white border rounded-lg p-6 max-h-[72vh] overflow-y-auto">
              <h2 className="text-base font-bold text-gray-900 mb-3">{currentPart?.title}</h2>
              {currentPart?.imageUrl && (
                <img src={currentPart.imageUrl} alt="Diagram" className="mb-4 rounded border max-h-52 mx-auto object-contain" />
              )}
              <div className="text-sm text-gray-700 whitespace-pre-line leading-relaxed">
                {sanitizeText(currentPart?.content)}
              </div>
            </div>

            {/* Cột phải: Câu hỏi */}
            <div className="bg-white border rounded-lg p-6 max-h-[72vh] overflow-y-auto flex flex-col gap-5">
              <h3 className="text-sm font-bold text-[#062962]">Câu hỏi Passage {currentPart?.partNo || activePartIndex + 1}</h3>

              {currentPart?.questionGroups?.map((group: any) => {
                const qType = (group.questionType || '').toUpperCase();
                const isTF = qType.includes('TRUE') || qType.includes('YES');
                const isChoice = qType.includes('MCQ') || qType.includes('CHOICE');

                return (
                  <div key={group.id} className="border rounded-lg p-4 bg-[#fafbfc] flex flex-col gap-3">
                    {group.instruction && (
                      <p className="text-xs font-medium text-gray-500 italic">
                        {sanitizeText(group.instruction)}
                      </p>
                    )}

                    {group.questions?.map((q: any) => (
                      <div key={q.id} className="pb-3 border-b border-gray-100 last:border-0 flex flex-col gap-2">
                        <p className="text-sm font-medium text-gray-900">
                          <b>Câu {q.questionNo}.</b> {sanitizeText(q.content || q.stem)}
                        </p>

                        {/* True / False / Not Given */}
                        {isTF && (
                          <div className="flex flex-wrap gap-3 pt-1">
                            {['TRUE', 'FALSE', 'NOT GIVEN'].map((opt) => (
                              <label key={opt} className="flex items-center gap-1.5 text-xs text-gray-700 cursor-pointer">
                                <input
                                  type="radio"
                                  name={`question-${q.id}`}
                                  checked={answers[q.id] === opt}
                                  onChange={() => handleAnswerChange(q.id, opt)}
                                  className="accent-[#062962]"
                                />
                                {opt}
                              </label>
                            ))}
                          </div>
                        )}

                        {/* Trắc nghiệm A, B, C, D */}
                        {isChoice && q.options && q.options.length > 0 && (
                          <div className="flex flex-col gap-1.5 pt-1">
                            {q.options.map((opt: any) => (
                              <label key={opt.label} className="flex items-start gap-2 text-xs text-gray-700 cursor-pointer">
                                <input
                                  type="radio"
                                  name={`question-${q.id}`}
                                  checked={answers[q.id] === opt.label}
                                  onChange={() => handleAnswerChange(q.id, opt.label)}
                                  className="mt-0.5 accent-[#062962]"
                                />
                                <span><b>{opt.label}.</b> {opt.content}</span>
                              </label>
                            ))}
                          </div>
                        )}

                        {/* Điền từ */}
                        {!isTF && !isChoice && (
                          <input
                            type="text"
                            value={answers[q.id] || ''}
                            onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                            placeholder="Nhập câu trả lời..."
                            className="w-full px-3 py-1.5 bg-gray-50 border rounded text-sm outline-none focus:border-[#062962]"
                          />
                        )}
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        </main>

        {/* Sidebar phải: Bảng câu hỏi & Nộp bài */}
        <aside className="border rounded-lg bg-white p-5 flex flex-col gap-4 h-fit sticky top-24">
          <div className="text-center pb-3 border-b">
            <span className="text-xs text-gray-500">Thời gian còn lại</span>
            <div className="text-2xl font-bold text-[#062962]">{formatTimer(timeLeft)}</div>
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
                    className={`h-8 rounded text-xs font-semibold border ${
                      isAnswered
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
