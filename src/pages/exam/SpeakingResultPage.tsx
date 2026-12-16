import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { CheckCircle2, ArrowLeft, RotateCcw } from 'lucide-react';
import attemptService from '@/services/attemptService';

interface SpeakingPartReview {
  partNo: number;
  partTitle: string;
  questions: {
    qNo: number;
    topic: string;
    prompt: string;
    feedback: any;
    bandScore: number;
    audioUrl?: string;
    transcript?: string;
    isAnswered: boolean;
  }[];
}

export default function SpeakingResultPage() {
  const { attemptId } = useParams();
  const navigate = useNavigate();
  const [bandScore, setBandScore] = useState('--');
  const [fluency, setFluency] = useState<number | string>('--');
  const [lexical, setLexical] = useState<number | string>('--');
  const [grammar, setGrammar] = useState<number | string>('--');
  const [pronunciation, setPronunciation] = useState<number | string>('--');
  const [testTitle, setTestTitle] = useState('');
  const [category, setCategory] = useState('');
  const [testId, setTestId] = useState('');
  const [reviews, setReviews] = useState<SpeakingPartReview[]>([]);

  // Lấy dữ liệu kết quả chấm từ API (GET /attempts/:id/result theo api.md)
  useEffect(() => {
    if (!attemptId) return;

    attemptService
      .getResult(attemptId)
      .then((res: any) => {
        const data = res?.data || res;
        if (data) {
          if (data.bandScore !== undefined) setBandScore(String(data.bandScore));
          if (data.test?.title) setTestTitle(data.test.title);
          if (data.test?.id) setTestId(String(data.test.id));
          if (data.test?.category) setCategory(String(data.test.category));
          if (data.criteria) {
            if (data.criteria.fluency !== undefined) setFluency(data.criteria.fluency);
            if (data.criteria.lexical !== undefined) setLexical(data.criteria.lexical);
            if (data.criteria.grammar !== undefined) setGrammar(data.criteria.grammar);
            if (data.criteria.pronunciation !== undefined) setPronunciation(data.criteria.pronunciation);
          }
          if (Array.isArray(data.speakingReviews)) {
            setReviews(data.speakingReviews);
          }
        }
      })
      .catch(() => {});
  }, [attemptId]);

  // Render an toàn feedback dạng chuỗi hoặc đối tượng { summary, strengths, improvements }
  const renderFeedback = (fb: any) => {
    if (!fb) return null;
    if (typeof fb === 'string') return fb;
    if (typeof fb === 'object') {
      return (
        <div className="space-y-1.5">
          {fb.summary && <p className="font-medium text-[#202d40]">{fb.summary}</p>}
          {Array.isArray(fb.strengths) && fb.strengths.length > 0 && (
            <div>
              <span className="font-semibold text-emerald-700">Điểm mạnh:</span>
              <ul className="list-disc list-inside ml-2 mt-0.5 space-y-0.5 text-gray-700">
                {fb.strengths.map((s: any, idx: number) => (
                  <li key={idx}>{typeof s === 'string' ? s : JSON.stringify(s)}</li>
                ))}
              </ul>
            </div>
          )}
          {Array.isArray(fb.improvements) && fb.improvements.length > 0 && (
            <div>
              <span className="font-semibold text-amber-700">Cần cải thiện:</span>
              <ul className="list-disc list-inside ml-2 mt-0.5 space-y-0.5 text-gray-700">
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
              Kết quả bài thi Speaking
            </h1>
            <p className="text-sm text-[#697586]">
              {category === 'GENERAL_TRAINING' ? 'IELTS General Training' : category === 'ACADEMIC' ? 'IELTS Academic' : 'IELTS'} · {testTitle}
            </p>
          </div>

          <button
            type="button"
            disabled={!testId}
            onClick={() => navigate(`/exam/speaking?testId=${testId}`)}
            className="h-10 px-4 bg-[#062962] hover:bg-[#0b3b84] text-white rounded-[6px] text-sm font-semibold transition cursor-pointer flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Làm lại bài thi</span>
          </button>
        </div>

        {/* Thống kê 4 tiêu chí chấm điểm IELTS chuẩn */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="bg-white border-2 border-[#062962] rounded-[10px] p-5 flex flex-col gap-1 col-span-2 md:col-span-1">
            <span className="text-xs text-[#062962] font-bold uppercase tracking-wider">Overall Band</span>
            <span className="text-4xl font-black text-[#062962]">{bandScore}</span>
          </div>

          <div className="bg-white border border-[#dfe5ee] rounded-[10px] p-5 flex flex-col gap-1">
            <span className="text-xs text-[#697586] font-medium">Fluency & Coherence</span>
            <span className="text-3xl font-extrabold text-[#202d40]">{fluency}</span>
            <span className="text-[11px] text-[#697586]">Độ lưu loát và mạch lạc</span>
          </div>

          <div className="bg-white border border-[#dfe5ee] rounded-[10px] p-5 flex flex-col gap-1">
            <span className="text-xs text-[#697586] font-medium">Lexical Resource</span>
            <span className="text-3xl font-extrabold text-[#202d40]">{lexical}</span>
            <span className="text-[11px] text-[#697586]">Vốn từ vựng</span>
          </div>

          <div className="bg-white border border-[#dfe5ee] rounded-[10px] p-5 flex flex-col gap-1">
            <span className="text-xs text-[#697586] font-medium">Grammar Range</span>
            <span className="text-3xl font-extrabold text-[#202d40]">{grammar}</span>
            <span className="text-[11px] text-[#697586]">Ngữ pháp & cấu trúc</span>
          </div>

          <div className="bg-white border border-[#dfe5ee] rounded-[10px] p-5 flex flex-col gap-1">
            <span className="text-xs text-[#697586] font-medium">Pronunciation</span>
            <span className="text-3xl font-extrabold text-[#202d40]">{pronunciation}</span>
            <span className="text-[11px] text-[#697586]">Phát âm & ngữ điệu</span>
          </div>
        </div>

        {/* Danh sách nhận xét theo Part */}
        <div className="flex flex-col gap-6">
          {reviews.map((part) => (
            <div
              key={part.partNo}
              className="bg-white border border-[#dfe5ee] rounded-[10px] overflow-hidden flex flex-col"
            >
              <div className="p-5 bg-[#f1f5fb] border-b border-[#dfe5ee] flex items-center justify-between">
                <h2 className="font-bold text-[#062962] text-base">
                  {part.partTitle}
                </h2>
                <span className="text-xs text-[#697586] font-medium">
                  {part.questions?.filter((q) => q.isAnswered).length || 0}/{part.questions?.length || 0} câu đã trả lời
                </span>
              </div>

              <div className="divide-y divide-[#dfe5ee]">
                {part.questions?.map((q) => (
                  <div key={q.qNo} className="p-6 flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3">
                        <span className="w-7 h-7 rounded-full bg-[#062962] text-white text-xs font-bold flex items-center justify-center shrink-0">
                          {q.qNo}
                        </span>
                        <div className="flex flex-col">
                          <span className="text-xs font-semibold text-[#697586] uppercase tracking-wide">
                            {q.topic}
                          </span>
                          <span className="text-sm font-semibold text-[#202d40]">
                            {q.prompt}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        {q.isAnswered ? (
                          <span className="px-2.5 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded text-xs font-bold">
                            Band {q.bandScore}
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 bg-gray-100 text-gray-500 border border-gray-200 rounded text-xs font-bold">
                            Bỏ qua
                          </span>
                        )}

                        {q.audioUrl ? (
                          <audio
                            src={q.audioUrl}
                            controls
                            className="h-8 w-52 max-w-full"
                          />
                        ) : (
                          <span className="text-xs text-gray-400 italic">Không có bản ghi</span>
                        )}
                      </div>
                    </div>

                    {q.transcript && (
                      <div className="ml-10 p-3 bg-blue-50/70 border border-blue-200 rounded-[8px] text-xs leading-relaxed text-[#1e3a8a]">
                        <span className="font-bold text-[#062962] block mb-0.5">Văn bản chuyển từ giọng nói (Speech-to-Text):</span>
                        <p className="italic">"{q.transcript}"</p>
                      </div>
                    )}

                    {q.feedback && (
                      <div className="ml-10 p-4 bg-[#f8fafc] border border-[#e2e8f0] rounded-[8px] text-xs leading-relaxed text-[#4b5563]">
                        <div className="flex items-center gap-1.5 font-bold text-[#062962] mb-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Nhận xét:</span>
                        </div>
                        <div>{renderFeedback(q.feedback)}</div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}

          {reviews.length === 0 && (
            <div className="p-16 bg-white border border-[#dfe5ee] rounded-[10px] text-center text-sm text-[#697586]">
              Chưa có dữ liệu bài làm hoặc đang chờ chấm điểm...
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
