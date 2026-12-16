import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Check, Eye, X, RotateCcw } from 'lucide-react';
import attemptService from '@/services/attemptService';

interface ResultQuestionItem {
  qNo: number;
  partNo: number;
  questionType: string;
  questionSummary: string;
  userAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  isAnswered: boolean;
}

function getQuestionElementId(question: Pick<ResultQuestionItem, 'qNo' | 'partNo'>) {
  return `question-${question.partNo}-${question.qNo}`;
}

export default function ListeningResultPage() {
  const { attemptId } = useParams();
  const [results, setResults] = useState<ResultQuestionItem[]>([]);
  const [bandScore, setBandScore] = useState('--');
  const [timeSpentText, setTimeSpentText] = useState('--:--');
  const [testTitle, setTestTitle] = useState('Listening Test');
  const [category, setCategory] = useState('');
  const [testId, setTestId] = useState('1');
  const [selectedPart, setSelectedPart] = useState<number | null>(null);
  const [pendingQuestionId, setPendingQuestionId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const partNumbers = Array.from(new Set(results.map((question) => question.partNo))).sort(
    (a, b) => a - b,
  );
  const activePartNo = partNumbers.find((partNo) => partNo === selectedPart) ?? partNumbers[0];
  const displayQuestions =
    activePartNo === undefined
      ? []
      : results.filter((question) => question.partNo === activePartNo);

  useEffect(() => {
    if (!pendingQuestionId) return;

    document.getElementById(pendingQuestionId)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setPendingQuestionId(null);
  }, [pendingQuestionId, selectedPart]);

  // Lấy kết quả từ API (GET /attempts/:id/result theo api.md)
  useEffect(() => {
    if (!attemptId || attemptId === 'undefined') {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    attemptService
      .getResult(attemptId)
      .then((res: any) => {
        const data = res?.data || res;
        if (data) {
          if (data.bandScore !== undefined) setBandScore(String(data.bandScore));
          if (data.timeSpentFormatted) setTimeSpentText(data.timeSpentFormatted);
          if (data.test?.title) setTestTitle(data.test.title);
          if (data.test?.id) setTestId(String(data.test.id));
          if (data.test?.category) setCategory(data.test.category);
          const questions = data.listeningQuestions ?? data.questions;
          if (Array.isArray(questions)) {
            setResults(questions);
          }
        }
      })
      .catch((err) => {
        console.error('Fetch listening result error:', err);
      })
      .finally(() => setIsLoading(false));
  }, [attemptId]);

  if (!attemptId || attemptId === 'undefined') {
    return (
      <div className="w-full bg-[#f8fafc] py-20 min-h-screen flex items-center justify-center">
        <div className="bg-white border border-[#dce1e7] rounded-lg p-8 max-w-md w-full text-center flex flex-col items-center">
          <p className="text-gray-800 font-semibold mb-2">Không tìm thấy thông tin kết quả thi</p>
          <p className="text-sm text-gray-500 mb-6">Mã lượt thi không hợp lệ hoặc chưa hoàn tất nộp bài.</p>
          <Link to="/tests" className="px-5 py-2.5 bg-[#062962] text-white rounded font-medium text-sm hover:bg-[#083a88]">
            Quay lại kho đề thi
          </Link>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="w-full bg-[#f8fafc] py-20 min-h-screen flex flex-col items-center justify-center">
        <div className="w-10 h-10 border-4 border-[#062962] border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-gray-600 font-medium text-sm">Đang tải kết quả bài thi Listening...</p>
      </div>
    );
  }

  const correctCount = results.filter((q) => q.isCorrect).length;
  const incorrectCount = results.filter((q) => q.isAnswered && !q.isCorrect).length;
  const skippedCount = results.filter((q) => !q.isAnswered).length;
  const categoryLabel = category === 'GENERAL_TRAINING' ? 'IELTS General Training' : category === 'ACADEMIC' ? 'IELTS Academic' : 'IELTS';

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-6xl px-4 py-5 lg:py-8">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm text-gray-500">Kết quả bài thi Listening · {categoryLabel}</p>
            <h1 className="mt-1 text-xl font-bold text-gray-800 sm:text-2xl">{testTitle}</h1>
          </div>
          <Link
            to="/tests"
            className="flex w-fit items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm hover:bg-gray-100"
          >
            <ArrowLeft size={16} /> Quay lại thư viện
          </Link>
        </div>

        <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <div className="min-h-28 rounded-2xl border border-gray-200 bg-[#062962] p-5 text-center flex flex-col items-center justify-center">
            <p className="text-sm text-white">Band Score</p>
            <p className="mt-3 text-3xl font-bold text-white">Band {bandScore}</p>
          </div>
          <div className="min-h-28 rounded-2xl border border-gray-200 bg-white p-5 text-center flex flex-col items-center justify-center">
            <p className="text-sm text-gray-500">Câu đúng</p>
            <p className="mt-3 text-3xl font-bold text-green-600">{correctCount}</p>
          </div>
          <div className="min-h-28 rounded-2xl border border-gray-200 bg-white p-5 text-center flex flex-col items-center justify-center">
            <p className="text-sm text-gray-500">Câu sai</p>
            <p className="mt-3 text-3xl font-bold text-red-600">{incorrectCount}</p>
          </div>
          <div className="min-h-28 rounded-2xl border border-gray-200 bg-white p-5 text-center flex flex-col items-center justify-center">
            <p className="text-sm text-gray-500">Chưa trả lời</p>
            <p className="mt-3 text-3xl font-bold text-gray-600">{skippedCount}</p>
          </div>
          <div className="min-h-28 rounded-2xl border border-gray-200 bg-white p-5 text-center flex flex-col items-center justify-center">
            <p className="text-sm text-gray-500">Thời gian làm bài</p>
            <p className="mt-3 text-2xl font-bold text-[#062962]">{timeSpentText}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
          <section className="min-w-0 rounded-2xl border border-gray-200 bg-white p-4 sm:p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-gray-800">Chi tiết đáp án các câu hỏi</h2>
              <div className="flex gap-3 text-xs text-gray-500">
                <span className="flex items-center gap-1">
                  <Check size={14} className="text-green-600" /> Đúng
                </span>
                <span className="flex items-center gap-1">
                  <X size={14} className="text-red-500" /> Sai
                </span>
                <span className="flex items-center gap-1">
                  <X size={14} className="text-gray-400" /> Bỏ qua
                </span>
              </div>
            </div>

            {partNumbers.length > 0 && (
              <div className="mb-4 flex flex-wrap gap-2">
                {partNumbers.map((partNo) => (
                  <button
                    key={partNo}
                    type="button"
                    aria-pressed={partNo === activePartNo}
                    onClick={() => setSelectedPart(partNo)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                      partNo === activePartNo
                        ? 'bg-[#062962] text-white'
                        : 'border border-gray-300 bg-white text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    Part {partNo}
                  </button>
                ))}
              </div>
            )}

            {isLoading && <p className="py-4 text-sm text-gray-500">Đang tải chi tiết đáp án...</p>}
            {!isLoading && results.length === 0 && (
              <p className="py-4 text-sm text-gray-500">Bài thi đã được ghi nhận và nộp thành công.</p>
            )}

            <div className="divide-y divide-gray-200">
              {displayQuestions.map((question) => {
                const isSkipped = !question.isAnswered;
                return (
                  <div
                    key={getQuestionElementId(question)}
                    id={getQuestionElementId(question)}
                    className="scroll-mt-24 py-4 first:pt-0"
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className={`shrink-0 pt-0.5 ${
                          question.isCorrect ? 'text-green-600' : isSkipped ? 'text-gray-400' : 'text-red-500'
                        }`}
                      >
                        {question.isCorrect ? <Check size={18} /> : <X size={18} />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-gray-800">
                          Câu {question.qNo}. {question.questionSummary}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          Part {question.partNo} · {question.questionType}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-4 text-sm">
                          <span>
                            <span className="text-gray-500">Bạn chọn:</span>{' '}
                            <strong className={isSkipped ? 'text-gray-400 italic' : 'text-gray-800'}>
                              {isSkipped ? '(Chưa trả lời)' : question.userAnswer}
                            </strong>
                          </span>
                          {!question.isCorrect && question.correctAnswer && (
                            <span>
                              <span className="text-gray-500">Đáp án đúng:</span>{' '}
                              <strong className="text-green-600">{question.correctAnswer}</strong>
                            </span>
                          )}
                          <span
                            className={`font-semibold ${
                              question.isCorrect ? 'text-green-600' : isSkipped ? 'text-gray-500' : 'text-red-500'
                            }`}
                          >
                            {question.isCorrect ? 'Lựa chọn đúng' : isSkipped ? 'Bỏ qua' : 'Lựa chọn sai'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <aside className="h-fit rounded-2xl border border-gray-200 bg-white p-4">
            <h3 className="mb-3 font-bold text-gray-800">Danh sách câu hỏi</h3>
            <div className="grid grid-cols-5 gap-2 sm:grid-cols-8 lg:grid-cols-5">
              {results.map((question) => (
                <button
                  key={getQuestionElementId(question)}
                  type="button"
                  aria-label={`Đi đến câu ${question.qNo}, Part ${question.partNo}`}
                  onClick={() => {
                    setSelectedPart(question.partNo);
                    setPendingQuestionId(getQuestionElementId(question));
                  }}
                  className={`aspect-square flex cursor-pointer items-center justify-center rounded-lg border text-xs font-medium transition hover:ring-2 hover:ring-[#062962] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#062962] ${
                    question.isCorrect
                      ? 'border-green-200 bg-green-100 text-green-700'
                      : question.isAnswered
                        ? 'border-red-200 bg-red-100 text-red-600'
                        : 'border-gray-200 text-gray-500'
                  }`}
                >
                  {question.qNo}
                </button>
              ))}
            </div>

            <Link
              to={`/review/${attemptId}`}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#062962] px-4 py-3 text-sm font-medium text-white hover:bg-[#041f49]"
            >
              <Eye size={16} /> Xem giải thích chi tiết
            </Link>
            <Link
              to={`/exam/listening?testId=${testId}`}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-gray-300 px-4 py-3 text-sm font-medium hover:bg-gray-100"
            >
              <RotateCcw size={16} /> Làm lại bài thi
            </Link>
          </aside>
        </div>
      </div>
    </div>
  );
}
