import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { X } from "lucide-react";
import testService from "@/services/testService";
import attemptService from "@/services/attemptService";
import type { SavedAttempt } from "@/type/attempt";
import { getCookie } from "@/utils/cookies";
import { normalizeTimeLimitSeconds } from "@/utils/timeLimit";

type Exam = {
  id: number;
  collection: string;
  name: string;
  skill: string;
  duration: string;
  durationMinutes?: number;
  parts: number;
  questions: number;
};



type TestDetailPageProps = {
  isOpen?: boolean;
  selectedExam?: Exam | null;
  onClose?: () => void;
};

type TimeSelection = "unlimited" | "standard" | "custom";
type TimeParts = {
  hours: number;
  minutes: number;
  seconds: number;
};

export default function TestDetailPage({
  isOpen = true,
  selectedExam = null,
  onClose,
}: TestDetailPageProps) {
  const navigate = useNavigate();
  const { id } = useParams();
  const [loadedExam, setLoadedExam] = useState<Exam | null>(null);
  const [timeSelection, setTimeSelection] = useState<TimeSelection>("unlimited");
  const [customTime, setCustomTime] = useState<TimeParts>({ hours: 0, minutes: 0, seconds: 0 });
  const [savedAttempt, setSavedAttempt] = useState<SavedAttempt | null>(null);
  const [isCheckingAttempt, setIsCheckingAttempt] = useState(false);
  const [isRestartingAttempt, setIsRestartingAttempt] = useState(false);

  // Nếu truy cập qua URL /tests/:id mà không truyền selectedExam
  useEffect(() => {
    if (!selectedExam && id) {
      testService
        .getTestById(id)
        .then((res: any) => {
          const t = res?.data || res;
          if (t) {
            setLoadedExam({
              id: Number(t.id),
              collection: t.category === "GENERAL_TRAINING" ? "IELTS General" : "IELTS Academic",
              name: t.title,
              skill: t.skill || "Listening",
              duration: `${t.durationMinutes || 30} phút`,
              durationMinutes: t.durationMinutes || 30,
              parts: t.parts?.length || 4,
              questions: t.questionsCount || 40,
            });
          }
        })
        .catch(() => { });
    }
  }, [selectedExam, id]);

  const exam = selectedExam || loadedExam;

  // Nếu đóng hoặc chưa có đề thì không hiển thị
  if (!isOpen || !exam) {
    return null;
  }

  const timeLimitSeconds = normalizeTimeLimitSeconds(
    timeSelection === "unlimited"
      ? null
      : timeSelection === "standard"
        ? (exam.durationMinutes ?? 0) * 60
        : customTime.hours * 3600 + customTime.minutes * 60 + customTime.seconds
  );
  const maximumMinuteOrSecond = customTime.hours === 24 ? 0 : 59;

  const handleClose = () => {
    if (onClose) {
      onClose();
    } else {
      navigate("/tests");
    }
  };

  const skillLower = (exam.skill || "").toLowerCase();

  const navigateToExam = (includeSelectedTimeLimit = true) => {
    if (skillLower === "listening") {
      navigate(`/exam/listening?testId=${exam.id}`,{
        state: {
          ...(includeSelectedTimeLimit ? { timeLimitSeconds } : {}),
        }
    });
    } else if (skillLower === "speaking") {
      navigate(`/exam/speaking?testId=${exam.id}`, {
        state: {
          ...(includeSelectedTimeLimit ? { timeLimitSeconds } : {}),
        }
    });
    } else if (skillLower === "writing") {
      navigate(`/exam/writing?testId=${exam.id}`, {
        state: {
          ...(includeSelectedTimeLimit ? { timeLimitSeconds } : {}),
        },
      });
    } else {
      navigate(`/exam/reading?testId=${exam.id}`, {
        state: {
          selectedExam: exam,
          ...(includeSelectedTimeLimit ? { timeLimitSeconds } : {}),
        },
      });
    }
    handleClose();
  };

  const handleStartExam = async () => {
    const token = getCookie("accessToken");
    if (!token) {
      navigate("/login");
      return;
    }

    setIsCheckingAttempt(true);
    try {
      const response = await attemptService.getSavedProgress(exam.id);
      const progress = response?.data?.data ?? response?.data ?? response;

      if (
        !progress ||
        typeof progress.hasInProgress !== "boolean" ||
        !Array.isArray(progress.savedAttempts)
      ) {
        throw new Error("Saved progress response is invalid");
      }

      if (progress.hasInProgress) {
        const latestAttempt = progress.savedAttempts?.[0] as SavedAttempt | undefined;
        if (!latestAttempt) {
          throw new Error("Saved progress was reported without an attempt record");
        }
        setSavedAttempt(latestAttempt);
        return;
      }

      navigateToExam();
    } catch (error) {
      console.error("Lỗi kiểm tra tiến trình bài thi:", error);
      alert("Không thể kiểm tra bài thi đang làm. Vui lòng thử lại!");
    } finally {
      setIsCheckingAttempt(false);
    }
  };

  const handleRestartAttempt = async () => {
    if (isRestartingAttempt) return;

    setIsRestartingAttempt(true);
    try {
      await attemptService.startAttempt({
        testId: exam.id,
        restart: true,
        customDurationMinutes: timeLimitSeconds === null
          ? null
          : Math.ceil(timeLimitSeconds / 60),
      });
      setSavedAttempt(null);
      navigateToExam();
    } catch (error) {
      console.error("Lỗi bắt đầu lại bài thi:", error);
      alert("Không thể bắt đầu lại bài thi. Vui lòng thử lại!");
    } finally {
      setIsRestartingAttempt(false);
    }
  };

  const parts =
    skillLower === "listening"
      ? [
        "Toàn bộ đề thi (4 phần - 40 câu hỏi)",
        "Part 1 (10 câu hỏi)",
        "Part 2 (10 câu hỏi)",
        "Part 3 (10 câu hỏi)",
        "Part 4 (10 câu hỏi)",
      ]
      : skillLower === "writing"
        ? [
          "Toàn bộ bài thi (2 phần)",
          "Task 1 (Báo cáo biểu đồ - tối thiểu 150 từ)",
          "Task 2 (Tiểu luận - tối thiểu 250 từ)",
        ]
        : skillLower === "speaking"
          ? [
            "Toàn bộ bài thi (3 phần)",
            "Part 1 (Phỏng vấn ngắn)",
            "Part 2 (Thuyết trình theo chủ đề)",
            "Part 3 (Thảo luận chuyên sâu)",
          ]
          : [
            "Toàn bộ đề thi (3 phần - 40 câu hỏi)",
            "Part 1 (13 câu hỏi)",
            "Part 2 (13 câu hỏi)",
            "Part 3 (14 câu hỏi)",
          ];

  return (
    <div
      className="fixed inset-0 bg-black/50 flex justify-center items-center z-50 p-4"
      onClick={handleClose}
    >
      <div
        className="bg-white w-full max-w-[500px] p-6 rounded-2xl relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={handleClose}
          className="absolute right-4 top-4 text-gray-400 hover:text-gray-600 cursor-pointer"
        >
          <X size={20} />
        </button>

        <div className="border-b pb-4">
          <h2 className="text-2xl font-bold text-gray-900">Chế độ luyện tập</h2>
        </div>

        <div className="border-b py-3">
          <h4 className="font-bold text-gray-900">
            {exam.name}
          </h4>
          <p className="pt-1 text-sm text-gray-500">
            {exam.collection ? `${exam.collection} · ` : ''}{exam.skill} · {exam.parts} phần thi · {exam.questions} câu hỏi
          </p>
        </div>

        <div className="py-3">
          <h6 className="font-bold text-sm text-gray-800 mb-2">1. Chọn phần thi bạn muốn luyện tập:</h6>
          <ul className="flex list-inside list-disc flex-col gap-1 text-sm text-gray-700">
            {parts.map((part) => (
              <li key={part} className="py-0.5">{part}</li>
            ))}
          </ul>
        </div>

        <div>
          <h6 className="font-bold text-sm text-gray-800 mb-2">2. Chọn thời gian làm bài:</h6>
          <select
            value={timeSelection}
            onChange={(event) => setTimeSelection(event.target.value as TimeSelection)}
            className="p-2.5 w-full border border-gray-300 rounded-lg text-sm bg-gray-50"
          >
            <option value="unlimited">Không giới hạn thời gian</option>
            <option value="standard">Thời gian chuẩn thi thật ({exam.duration})</option>
            <option value="custom">Tùy chỉnh thời gian</option>
          </select>

          {timeSelection === "custom" && (
            <>
              <div className="mt-3 grid grid-cols-3 overflow-hidden rounded-lg border border-gray-300 bg-gray-50">
                {([
                  { key: "hours", label: "Giờ", count: 25 },
                  { key: "minutes", label: "Phút", count: maximumMinuteOrSecond + 1 },
                  { key: "seconds", label: "Giây", count: maximumMinuteOrSecond + 1 },
                ] as const).map(({ key, label, count }, index) => (
                  <div key={key} className={`relative ${index < 2 ? "border-r border-gray-300" : ""}`}>
                    <select
                      aria-label={label}
                      value={customTime[key]}
                      onChange={(event) => {
                        const value = Number(event.target.value);
                        setCustomTime((current) => {
                          const next = { ...current, [key]: value };
                          if (next.hours === 24) {
                            next.minutes = 0;
                            next.seconds = 0;
                          }
                          return next;
                        });
                      }}
                      className="h-12 w-full appearance-none bg-transparent px-2 text-center font-mono text-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[#062962]"
                    >
                      {Array.from({ length: count }, (_, value) => (
                        <option key={value} value={value}>{String(value).padStart(2, "0")}</option>
                      ))}
                    </select>
                    {index < 2 && (
                      <span className="pointer-events-none absolute right-1 top-0 flex h-12 items-center text-lg text-gray-500">:</span>
                    )}
                    <span className="block border-t border-gray-200 py-1 text-center text-xs text-gray-500">
                      {label}
                    </span>
                  </div>
                ))}
              </div>
              <p className="mt-1 text-xs text-gray-500">
                00:00:00 hoặc thời gian quá 24 giờ sẽ được xem là không giới hạn.
              </p>
            </>
          )}
        </div>

        <button
          onClick={handleStartExam}
          disabled={isCheckingAttempt}
          className="w-full mt-6 py-3 bg-[#062962] hover:bg-[#0b3b84] disabled:opacity-60 text-white font-semibold rounded-xl cursor-pointer transition"
        >
          {isCheckingAttempt ? "Đang kiểm tra tiến trình..." : "Bắt đầu làm bài"}
        </button>
      </div>

      {savedAttempt && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="saved-attempt-title"
            className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <h3 id="saved-attempt-title" className="text-lg font-bold text-gray-900">
              Đã tìm thấy bài thi đang làm
            </h3>
            <p className="mt-2 text-sm text-gray-600">
              Lần lưu gần nhất: {new Date(savedAttempt.lastSavedAt).toLocaleString()}.
              Đã trả lời {savedAttempt.answeredCount} câu, hiện ở phần {savedAttempt.currentPartNo}.
            </p>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                onClick={() => setSavedAttempt(null)}
                disabled={isRestartingAttempt}
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-60"
              >
                Để sau
              </button>
              <button
                onClick={() => navigateToExam(false)}
                disabled={isRestartingAttempt}
                className="rounded-lg bg-[#062962] px-3 py-2 text-sm font-semibold text-white hover:bg-[#0b3b84] disabled:opacity-60"
              >
                Tiếp tục làm bài
              </button>
              <button
                onClick={handleRestartAttempt}
                disabled={isRestartingAttempt}
                className="rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {isRestartingAttempt ? "Đang bắt đầu lại..." : "Làm lại từ đầu"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
