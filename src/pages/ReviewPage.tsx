import { useState, useEffect } from "react";
import { ArrowLeft, Check, RotateCcw, X } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import attemptService from "@/services/attemptService";

type ReviewQuestion = {
  id: number;
  content: string;
  answer: string;
  correct: string;
  status: "correct" | "wrong" | "skipped";
  evidenceLabel?: string;
  evidence?: string;
};

export default function ReviewPage() {
  const { attemptId } = useParams();
  const [isLoading, setIsLoading] = useState(true);
  const [examTitle, setExamTitle] = useState("IELTS Reading Test");
  const [questions, setQuestions] = useState<ReviewQuestion[]>([]);
  const [testId, setTestId] = useState<string | number>("");
  const [skill, setSkill] = useState<string>("reading");

  // Lấy dữ liệu giải thích chi tiết từ API (GET /attempts/:id/review)
  useEffect(() => {
    if (!attemptId || attemptId === "undefined") {
      setIsLoading(false);
      return;
    }

    let isMounted = true;
    attemptService
      .getReview(attemptId)
      .then((res: any) => {
        if (!isMounted) return;
        const data = res?.data || res;
        if (data?.test?.title) {
          setExamTitle(data.test.title);
        }

        const tId = data?.test?.id || data?.testId || "";
        const tSkill = (data?.test?.skill || "reading").toLowerCase();
        if (tId) setTestId(tId);
        if (tSkill) setSkill(tSkill);

        if (Array.isArray(data?.parts)) {
          const list: ReviewQuestion[] = [];
          data.parts.forEach((part: any) => {
            part.questionGroups?.forEach((group: any) => {
              group.questions?.forEach((q: any) => {
                const statusStr = (q.status || "").toLowerCase();
                list.push({
                  id: q.questionNo,
                  content: q.stem || `Câu hỏi ${q.questionNo}`,
                  answer: q.userAnswer || "Chưa trả lời",
                  correct: Array.isArray(q.correctAnswers)
                    ? q.correctAnswers.join(" / ")
                    : q.correctAnswers || "",
                  status:
                    statusStr === "correct"
                      ? "correct"
                      : statusStr === "skipped"
                      ? "skipped"
                      : "wrong",
                  evidenceLabel: q.transcriptLocation ? `Vị trí dẫn chứng` : "Giải thích đáp án",
                  evidence: q.explanation || q.transcriptLocation || "",
                });
              });
            });
          });
          if (list.length > 0) setQuestions(list);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [attemptId]);

  if (!attemptId || attemptId === "undefined") {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="bg-white border border-gray-200 rounded-lg p-8 max-w-md w-full text-center flex flex-col items-center">
          <p className="text-gray-800 font-semibold mb-2">Không tìm thấy thông tin bài thi</p>
          <p className="text-sm text-gray-500 mb-6">Mã lượt thi không hợp lệ hoặc chưa hoàn tất.</p>
          <Link to="/tests" className="px-5 py-2.5 bg-[#062962] text-white rounded font-medium text-sm hover:bg-[#083a88]">
            Quay lại kho đề thi
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-6xl px-4 py-5 lg:py-8">
        {/* Header */}
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm text-gray-500">Xem lại bài thi</p>
            <h1 className="mt-1 text-xl font-bold text-gray-800 sm:text-2xl">{examTitle}</h1>
          </div>
          <Link
            to={`/result/${attemptId ?? "1"}`}
            className="flex w-fit items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm hover:bg-gray-100"
          >
            <ArrowLeft size={16} /> Quay lại kết quả
          </Link>
        </div>

        {/* Nội dung Review */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
          <section className="min-w-0 rounded-2xl border border-gray-200 bg-white p-4 sm:p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-gray-800">Đáp án & Lời giải chi tiết</h2>
              <div className="flex gap-3 text-xs text-gray-500">
                <span className="flex items-center gap-1">
                  <Check size={14} className="text-green-600" /> Đúng
                </span>
                <span className="flex items-center gap-1">
                  <X size={14} className="text-red-500" /> Sai / Bỏ qua
                </span>
              </div>
            </div>

            {isLoading && <p className="text-sm text-gray-500 py-4">Đang tải giải thích chi tiết...</p>}

            {!isLoading && questions.length === 0 && (
              <p className="text-sm text-gray-500 py-4">Không có dữ liệu câu hỏi cho bài thi này.</p>
            )}

            <div className="divide-y divide-gray-200">
              {questions.map((question) => {
                const isCorrect = question.status === "correct";
                return (
                  <div key={question.id} className="py-4 first:pt-0">
                    <div className="flex items-start gap-3">
                      <span className={`shrink-0 pt-0.5 ${isCorrect ? "text-green-600" : "text-red-500"}`}>
                        {isCorrect ? <Check size={18} /> : <X size={18} />}
                      </span>

                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-gray-800">
                          Câu {question.id}. {question.content}
                        </p>

                        <div className="mt-2 flex flex-wrap items-center gap-4 text-sm">
                          <span>
                            <span className="text-gray-500">Bạn chọn:</span>{" "}
                            <strong className="text-gray-800">{question.answer}</strong>
                          </span>
                          <span>
                            <span className="text-gray-500">Đáp án đúng:</span>{" "}
                            <strong className="text-green-600">{question.correct || "N/A"}</strong>
                          </span>
                        </div>

                        {question.evidence && (
                          <div className="mt-2 text-sm text-[#062962]">
                            <span className="font-semibold">{question.evidenceLabel}:</span>{" "}
                            <span className="text-gray-700">{question.evidence}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Cột danh sách câu hỏi */}
          <aside className="h-fit rounded-2xl border border-gray-200 bg-white p-4">
            <h3 className="mb-3 font-bold text-gray-800">Danh sách câu hỏi</h3>
            <div className="grid grid-cols-5 gap-2 sm:grid-cols-8 lg:grid-cols-5">
              {Array.from({ length: Math.max(40, questions.length) }, (_, index) => {
                const id = index + 1;
                const item = questions.find((q) => q.id === id);

                return (
                  <div
                    key={id}
                    className={`aspect-square flex items-center justify-center rounded-lg border text-xs font-medium ${
                      item?.status === "correct"
                        ? "border-green-200 bg-green-100 text-green-700"
                        : item?.status === "wrong"
                        ? "border-red-200 bg-red-100 text-red-600"
                        : "border-gray-200 text-gray-500"
                    }`}
                  >
                    {id}
                  </div>
                );
              })}
            </div>

            <Link
              to={testId ? `/exam/${skill}?testId=${testId}` : `/exam/${skill}`}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-gray-300 px-4 py-3 text-sm font-medium hover:bg-gray-100"
            >
              <RotateCcw size={16} /> Làm lại bài thi
            </Link>
          </aside>
        </div>
      </div>
    </div>
  );
}
