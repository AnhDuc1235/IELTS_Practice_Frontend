import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { RotateCcw, ArrowLeft, CheckCircle2, FileText } from 'lucide-react';
import attemptService from '@/services/attemptService';

// Dữ liệu trả về từ GET /attempts/:id/result -> writingReviews[]
interface TaskReviewData {
  taskNo: number;
  taskTitle: string;
  prompt?: string;
  wordCount: number;
  minWordsRequired: number;
  bandScore: number;
  isAnswered: boolean;
  criteriaScores: {
    taskAchievement?: number;
    coherenceCohesion?: number;
    lexicalResource?: number;
    grammaticalRange?: number;
  } | null;
  feedback: any;
  userEssay: string;
}

export default function WritingResultPage() {
  const { attemptId } = useParams();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<number>(1);
  const [overallBand, setOverallBand] = useState('--');
  const [testTitle, setTestTitle] = useState('');
  const [category, setCategory] = useState('');
  const [testId, setTestId] = useState('');
  const [reviews, setReviews] = useState<TaskReviewData[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Tải kết quả từ API (GET /attempts/:id/result theo api.md)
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
          if (data.bandScore !== undefined) setOverallBand(String(data.bandScore));
          if (data.test?.title) setTestTitle(data.test.title);
          if (data.test?.id) setTestId(String(data.test.id));
          if (data.test?.category) setCategory(String(data.test.category));
          if (Array.isArray(data.writingReviews)) {
            setReviews(data.writingReviews);
          }
        }
      })
      .catch((err) => {
        console.error('Fetch writing result error:', err);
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
        <p className="text-gray-600 font-medium text-sm">Đang tải kết quả bài thi Writing...</p>
      </div>
    );
  }

  const currentReview = reviews.find((r) => r.taskNo === activeTab) || reviews[0];
  const totalWords = reviews.reduce((sum, r) => sum + (r.wordCount || 0), 0);

  // Hiển thị feedback an toàn khi API trả về string hoặc object { summary, strengths, improvements }
  const renderFeedback = (fb: any) => {
    if (!fb) return null;
    if (typeof fb === 'string') return fb;
    if (typeof fb === 'object') {
      return (
        <div className="space-y-2">
          {fb.summary && <p className="font-medium text-[#202d40]">{fb.summary}</p>}
          {Array.isArray(fb.strengths) && fb.strengths.length > 0 && (
            <div>
              <span className="font-semibold text-emerald-700">Điểm mạnh:</span>
              <ul className="list-disc list-inside ml-2 mt-1 space-y-0.5 text-gray-700">
                {fb.strengths.map((s: any, idx: number) => (
                  <li key={idx}>{typeof s === 'string' ? s : JSON.stringify(s)}</li>
                ))}
              </ul>
            </div>
          )}
          {Array.isArray(fb.improvements) && fb.improvements.length > 0 && (
            <div>
              <span className="font-semibold text-amber-700">Cần cải thiện:</span>
              <ul className="list-disc list-inside ml-2 mt-1 space-y-0.5 text-gray-700">
                {fb.improvements.map((s: any, idx: number) => (
                  <li key={idx}>{typeof s === 'string' ? s : JSON.stringify(s)}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      );
    }
    return String(fb);
  };

  return (
    <div className="w-full bg-[#f8fafc] py-10 min-h-screen">
      <div className="w-full max-w-[1240px] mx-auto px-6 flex flex-col gap-8">
        {/* Nút quay lại */}
        <Link
          to="/tests"
          className="inline-flex items-center gap-2 text-xs text-[#697586] hover:text-[#062962] font-semibold transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Về danh sách đề thi</span>
        </Link>

        {/* Tiêu đề & Hành động */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="text-3xl font-bold text-[#062962]">
              Kết quả bài thi Writing
            </h1>
            <p className="text-sm text-[#697586]">
              {category === 'GENERAL_TRAINING' ? 'IELTS General Training' : category === 'ACADEMIC' ? 'IELTS Academic' : 'IELTS'} · {testTitle}
            </p>
          </div>

          <button
            type="button"
            disabled={!testId}
            onClick={() => navigate(`/exam/writing?testId=${testId}`)}
            className="h-10 px-4 bg-[#062962] hover:bg-[#0b3b84] text-white rounded-[6px] text-sm font-semibold transition cursor-pointer flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Làm lại bài thi</span>
          </button>
        </div>

        {/* 4 Card tổng quan điểm */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white border-2 border-[#062962] rounded-[10px] p-5 flex flex-col gap-1">
            <span className="text-xs text-[#062962] font-bold uppercase tracking-wider">Overall Band</span>
            <span className="text-4xl font-black text-[#062962]">{overallBand}</span>
          </div>

          <div className="bg-white border border-[#dfe5ee] rounded-[10px] p-5 flex flex-col gap-1">
            <span className="text-xs text-[#697586] font-medium">Task 1 Band</span>
            <span className="text-3xl font-extrabold text-[#202d40]">{reviews[0]?.isAnswered ? reviews[0].bandScore : '--'}</span>
            <span className="text-[11px] text-[#697586]">{reviews[0]?.wordCount || 0} từ (≥ {reviews[0]?.minWordsRequired ?? 150} từ)</span>
          </div>

          <div className="bg-white border border-[#dfe5ee] rounded-[10px] p-5 flex flex-col gap-1">
            <span className="text-xs text-[#697586] font-medium">Task 2 Band</span>
            <span className="text-3xl font-extrabold text-[#202d40]">{reviews[1]?.isAnswered ? reviews[1].bandScore : '--'}</span>
            <span className="text-[11px] text-[#697586]">{reviews[1]?.wordCount || 0} từ (≥ {reviews[1]?.minWordsRequired ?? 250} từ)</span>
          </div>

          <div className="bg-white border border-[#dfe5ee] rounded-[10px] p-5 flex flex-col gap-1">
            <span className="text-xs text-[#697586] font-medium">Tổng số từ viết</span>
            <span className="text-3xl font-extrabold text-[#202d40]">{totalWords}</span>
            <span className="text-[11px] text-emerald-600 font-semibold">Đã nộp bài</span>
          </div>
        </div>

        {/* Khối xem chi tiết theo từng Task */}
        {reviews.length > 0 ? (
          <div className="bg-white border border-[#dfe5ee] rounded-[10px] overflow-hidden flex flex-col">
            <div className="flex border-b border-[#dfe5ee] bg-[#f8fafc]">
              {reviews.map((r) => (
                <button
                  key={r.taskNo}
                  type="button"
                  onClick={() => setActiveTab(r.taskNo)}
                  className={`flex-1 py-4 px-6 text-sm font-bold border-b-2 transition cursor-pointer flex items-center justify-center gap-2 ${
                    activeTab === r.taskNo
                      ? 'border-[#062962] text-[#062962] bg-white'
                      : 'border-transparent text-[#697586] hover:text-[#202d40]'
                  }`}
                >
                  <span>{r.taskTitle}</span>
                  <span className="text-xs px-2 py-0.5 rounded bg-[#eaf1fc] text-[#062962]">
                    {r.isAnswered ? `Band ${r.bandScore}` : 'Bỏ trống'}
                  </span>
                </button>
              ))}
            </div>

            {currentReview && (
              <div className="p-6 md:p-8 flex flex-col gap-8">
                {currentReview.isAnswered && currentReview.criteriaScores && (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="p-4 bg-[#f8fafc] border border-[#e2e8f0] rounded-[8px] flex flex-col gap-1">
                      <span className="text-[11px] text-[#697586] font-semibold">Task Response (TR)</span>
                      <span className="text-2xl font-bold text-[#062962]">{currentReview.criteriaScores.taskAchievement}</span>
                      <span className="text-[10px] text-[#647080]">Đáp ứng yêu cầu đề bài</span>
                    </div>
                    <div className="p-4 bg-[#f8fafc] border border-[#e2e8f0] rounded-[8px] flex flex-col gap-1">
                      <span className="text-[11px] text-[#697586] font-semibold">Coherence & Cohesion (CC)</span>
                      <span className="text-2xl font-bold text-[#062962]">{currentReview.criteriaScores.coherenceCohesion}</span>
                      <span className="text-[10px] text-[#647080]">Tính mạch lạc & liên kết</span>
                    </div>
                    <div className="p-4 bg-[#f8fafc] border border-[#e2e8f0] rounded-[8px] flex flex-col gap-1">
                      <span className="text-[11px] text-[#697586] font-semibold">Lexical Resource (LR)</span>
                      <span className="text-2xl font-bold text-[#062962]">{currentReview.criteriaScores.lexicalResource}</span>
                      <span className="text-[10px] text-[#647080]">Vốn từ vựng sử dụng</span>
                    </div>
                    <div className="p-4 bg-[#f8fafc] border border-[#e2e8f0] rounded-[8px] flex flex-col gap-1">
                      <span className="text-[11px] text-[#697586] font-semibold">Grammatical Range (GRA)</span>
                      <span className="text-2xl font-bold text-[#062962]">{currentReview.criteriaScores.grammaticalRange}</span>
                      <span className="text-[10px] text-[#647080]">Độ chính xác ngữ pháp</span>
                    </div>
                  </div>
                )}

                {currentReview.feedback && (
                  <div className="p-5 bg-sky-50 border border-sky-200 rounded-[10px] flex flex-col gap-2">
                    <div className="flex items-center gap-2 font-bold text-[#062962] text-sm">
                      <CheckCircle2 className="w-4 h-4 text-sky-600" />
                      <span>Nhận xét chi tiết:</span>
                    </div>
                    <div className="text-xs text-[#202d40] leading-relaxed">
                      {renderFeedback(currentReview.feedback)}
                    </div>
                  </div>
                )}

                {!currentReview.isAnswered && (
                  <div className="p-5 bg-gray-50 border border-gray-200 rounded-[10px] text-sm text-gray-500 text-center">
                    Bạn chưa làm {currentReview.taskTitle} (bỏ trống).
                  </div>
                )}

                {currentReview.userEssay && (
                  <div className="flex flex-col gap-2">
                    <h3 className="text-sm font-bold text-[#202d40] flex items-center gap-2">
                      <FileText className="w-4 h-4 text-[#062962]" />
                      <span>Bài viết của bạn ({currentReview.wordCount} từ)</span>
                    </h3>
                    <div className="p-5 bg-white border border-[#dfe5ee] rounded-[8px] text-xs leading-relaxed text-[#202d40] whitespace-pre-line font-serif">
                      {currentReview.userEssay}
                    </div>
                  </div>
                )}

              </div>
            )}
          </div>
        ) : (
          <div className="p-16 bg-white border border-[#dfe5ee] rounded-[10px] text-center text-sm text-[#697586]">
            Chưa có dữ liệu bài làm hoặc đang chờ chấm điểm bài viết...
          </div>
        )}
      </div>
    </div>
  );
}
