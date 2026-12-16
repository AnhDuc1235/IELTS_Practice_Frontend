import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
    BookOpen,
    Clock,
    Grid2X2,
    Headphones,
    Mic,
    PenLine
} from "lucide-react";
import TestDetailPage from "./TestDetailPage";
import testService from "@/services/testService";
import attemptService from "@/services/attemptService";
import { getCookie } from "@/utils/cookies";

type AttemptHistoryItem = {
    testId?: number | string;
    status?: string;
};

const TESTS_PER_PAGE = 12;
const TESTS_API_PAGE_SIZE = 50;
const ATTEMPTS_API_PAGE_SIZE = 100;

const extractPage = <T,>(response: unknown) => {
    const root = response && typeof response === "object"
        ? response as Record<string, unknown>
        : {};
    const nested = root.data;
    const body = nested && typeof nested === "object" && !Array.isArray(nested)
        ? nested as Record<string, unknown>
        : root;
    const pageItems = Array.isArray(body.data)
        ? body.data
        : Array.isArray(root.data)
            ? root.data
            : Array.isArray(response)
                ? response
                : null;

    if (!pageItems) {
        throw new Error("The API returned an invalid paginated response");
    }

    const pagination = body.pagination && typeof body.pagination === "object"
        ? body.pagination as Record<string, unknown>
        : {};
    const pages = Number(pagination.totalPages);

    return {
        items: pageItems as T[],
        totalPages: Number.isInteger(pages) && pages > 0 ? pages : 1,
    };
};

export default function TestListPage() {
    const navigate = useNavigate();
    const skills = [
        { label: "Tất cả các kỹ năng", icon: Grid2X2 },
        { label: "Listening", icon: Headphones },
        { label: "Reading", icon: BookOpen },
        { label: "Writing", icon: PenLine },
        { label: "Speaking", icon: Mic }
    ];
    const [selectedSkill, setSelectedSkill] = useState("Tất cả các kỹ năng");

    const [isOpen, setIsOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [isHistoryLoading, setIsHistoryLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [historyError, setHistoryError] = useState("");

    type Exam = {
        id: number;
        collection: string;
        name: string;
        duration: string;
        durationMinutes: number;
        skill: string;
        parts: number;
        questions: number;
    };
    const [selectedExam, setSelectedExam] = useState<Exam | null>(null);
    const [apiExams, setApiExams] = useState<Exam[]>([]);
    const [completedAttemptsByTest, setCompletedAttemptsByTest] = useState<Record<number, number>>({});
    const [inProgressByTest, setInProgressByTest] = useState<Record<number, boolean>>({});
    const [attemptFilter, setAttemptFilter] = useState<"all" | "in_progress">("all");
    const [currentPage, setCurrentPage] = useState(1);

    const [searchTerm, setSearchTerm] = useState("");
    const [searchQuery, setSearchQuery] = useState("");

    // Load every matching test so counts can sort and filter across server pages.
    useEffect(() => {
        let isCurrent = true;
        setIsLoading(true);
        setLoadError("");
        const skillParam = selectedSkill === "Tất cả các kỹ năng" ? undefined : selectedSkill.toLowerCase();

        const loadTests = async () => {
            try {
                const params = {
                    skill: skillParam,
                    page: 1,
                    limit: TESTS_API_PAGE_SIZE,
                    search: searchQuery || undefined,
                    sort: "newest",
                };
                const firstResponse = await testService.getStudentTests(params);
                const firstPage = extractPage<any>(firstResponse);
                const tests = [...firstPage.items];

                for (let page = 2; page <= firstPage.totalPages; page += 1) {
                    const response = await testService.getStudentTests({ ...params, page });
                    tests.push(...extractPage<any>(response).items);
                }

                const mapped: Exam[] = tests.map((t: any) => ({
                    id: Number(t.id),
                    collection: t.category === 'GENERAL_TRAINING' ? 'IELTS General' : 'IELTS Academic',
                    name: t.title,
                    skill: t.skill || 'Listening',
                    duration: `${t.durationMinutes || 30} phút`,
                    durationMinutes: t.durationMinutes || 30,
                    parts: t.partsCount || 4,
                    questions: t.totalQuestions || t.questionsCount || 40,
                }));

                if (isCurrent) setApiExams(mapped);
            } catch (error) {
                console.error("Lỗi tải danh sách đề thi:", error);
                if (isCurrent) {
                    setApiExams([]);
                    setLoadError("Không thể tải danh sách đề thi. Vui lòng thử lại.");
                }
            } finally {
                if (isCurrent) setIsLoading(false);
            }
        };

        void loadTests();
        return () => {
            isCurrent = false;
        };
    }, [selectedSkill, searchQuery]);

    useEffect(() => {
        let isCurrent = true;

        const loadAttemptHistory = async () => {
            if (!getCookie("accessToken")) {
                setIsHistoryLoading(false);
                return;
            }

            setIsHistoryLoading(true);
            setHistoryError("");
            try {
                const params = { page: 1, limit: ATTEMPTS_API_PAGE_SIZE };
                const firstPage = extractPage<AttemptHistoryItem>(
                    await attemptService.getHistory(params)
                );
                const attempts = [...firstPage.items];

                for (let page = 2; page <= firstPage.totalPages; page += 1) {
                    const response = await attemptService.getHistory({ ...params, page });
                    attempts.push(...extractPage<AttemptHistoryItem>(response).items);
                }

                const completedCounts: Record<number, number> = {};
                const inProgressTests: Record<number, boolean> = {};
                for (const attempt of attempts) {
                    const testId = Number(attempt.testId);
                    if (!Number.isFinite(testId)) continue;

                    const status = (attempt.status || "").toLowerCase();
                    if (["graded", "submitted", "completed"].includes(status)) {
                        completedCounts[testId] = (completedCounts[testId] || 0) + 1;
                    } else if (status === "in_progress") {
                        inProgressTests[testId] = true;
                    }
                }

                if (isCurrent) {
                    setCompletedAttemptsByTest(completedCounts);
                    setInProgressByTest(inProgressTests);
                }
            } catch (error) {
                console.error("Lỗi tải lịch sử làm bài:", error);
                if (isCurrent) {
                    setHistoryError("Không thể tải lịch sử làm bài; số lượt và trạng thái đề có thể chưa chính xác.");
                }
            } finally {
                if (isCurrent) setIsHistoryLoading(false);
            }
        };

        void loadAttemptHistory();
        return () => {
            isCurrent = false;
        };
    }, []);

    const filteredExams = apiExams
        .filter((exam) => attemptFilter === "all" || inProgressByTest[exam.id])
        .sort((a, b) => (completedAttemptsByTest[b.id] || 0) - (completedAttemptsByTest[a.id] || 0));
    const totalPages = Math.max(1, Math.ceil(filteredExams.length / TESTS_PER_PAGE));
    const visibleExams = filteredExams.slice(
        (currentPage - 1) * TESTS_PER_PAGE,
        currentPage * TESTS_PER_PAGE
    );

    const handleSearch = () => {
        setSearchQuery(searchTerm.trim());
        setCurrentPage(1);
    };

    const handleOpenPopup = (exam: Exam) => {
        const token = getCookie("accessToken");
        if (!token) {
            navigate("/login");
            return;
        }
        setSelectedExam(exam);
        setIsOpen(true);
    };

    const changeSkill = (skill: string) => {
        setSelectedSkill(skill);
        setCurrentPage(1);
    };

    const changeAttemptFilter = (filter: "all" | "in_progress") => {
        setAttemptFilter(filter);
        setCurrentPage(1);
    };

    return (
        <div className="min-h-screen bg-gray-50">
            <TestDetailPage
                isOpen={isOpen}
                selectedExam={selectedExam}
                onClose={() => setIsOpen(false)}
            />
            <div className="mx-auto max-w-6xl px-4">
                <h2 className="pt-6 text-xl sm:pt-8 sm:text-2xl font-bold">Thư viện đề thi IELTS</h2>
                <p className="pt-2 text-sm sm:text-base text-gray-500">Luyện tập với kho đề IELTS, tự chọn phần thi và thời gian phù hợp với bạn.</p>
                <div className="pt-6 flex flex-wrap gap-2 sm:gap-3 lg:pt-8">
                    {skills.map(({ label, icon: Icon }) => (
                        <button
                            key={label}
                            type="button"
                            className={`flex items-center justify-center gap-2 px-4 py-3 sm:px-4 text-sm border rounded-2xl cursor-pointer ${selectedSkill === label ? "bg-[#062962] text-white" : "border-gray-500 hover:bg-[#062962] hover:text-white"}`}
                            onClick={() => changeSkill(label)}
                        >
                            <Icon size={20} />
                            {label}
                        </button>
                    ))}
                </div>
                <div className="py-5 sm:py-6 flex flex-col sm:flex-row gap-3 sm:gap-4">
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            handleSearch();
                        }}
                        className="w-full sm:flex-1 flex items-center bg-gray-200 border border-gray-500 rounded-lg px-4 transition-colors focus-within:border-gray-300">
                        <input type="text" placeholder="Tìm kiếm tên đề thi..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full py-3 bg-gray-200 text-gray-800 rounded-lg focus:outline-none" />
                        <button type="submit" className="cursor-pointer">
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                width="22"
                                height="22"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <circle cx="11" cy="11" r="8" />
                                <path d="m21 21-4.35-4.35" />
                            </svg>
                        </button>
                    </form>
                    <select
                        value={attemptFilter}
                        onChange={(e) => changeAttemptFilter(e.target.value as "all" | "in_progress")}
                        className="px-4 py-3 border border-gray-500 rounded-lg w-full sm:w-48 bg-white cursor-pointer focus:outline-none"
                        aria-label="Lọc theo trạng thái làm bài"
                    >
                        <option value="all">Tất cả đề thi</option>
                        <option value="in_progress">Đang làm dở</option>
                    </select>
                </div>
                <p className="pt-2 text-sm text-gray-500">
                    Hiển thị: {filteredExams.length} đề
                </p>

                {loadError && (
                    <p className="py-3 text-sm text-red-600">{loadError}</p>
                )}
                {historyError && (
                    <p className="py-3 text-sm text-red-600">{historyError}</p>
                )}

                {(isLoading || isHistoryLoading) && (
                    <p className="py-12 text-center text-gray-500 font-medium">
                        {isLoading ? "Đang tải danh sách đề thi..." : "Đang tải lịch sử làm bài..."}
                    </p>
                )}

                {!isLoading && !isHistoryLoading && filteredExams.length === 0 && (
                    <p className="py-12 text-center text-gray-500 font-medium">Không tìm thấy đề thi nào phù hợp với bộ lọc.</p>
                )}

                {!isLoading && !isHistoryLoading && (
                    <div className="py-5 sm:py-8 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-4">
                        {visibleExams.map((exam) => {
                            const hasInProgressAttempt = Boolean(inProgressByTest[exam.id]);
                            return (
                                <div
                                    key={exam.id}
                                    className={`min-w-0 border border-gray-300 rounded-lg px-4 sm:px-5 py-4 sm:py-5 flex flex-col justify-between ${hasInProgressAttempt ? "bg-gray-200" : "bg-white"}`}
                                >
                                    <div>
                                        <div className="flex items-start justify-between gap-2">
                                            {exam.collection ? (
                                                <p className="text-xs text-gray-500 font-medium">{exam.collection}</p>
                                            ) : null}
                                            {hasInProgressAttempt && (
                                                <span className="shrink-0 rounded-full bg-gray-300 px-2 py-0.5 text-xs font-medium text-gray-700">
                                                    Đang làm
                                                </span>
                                            )}
                                        </div>
                                        <h2 className={`text-base sm:text-lg font-bold mt-1 ${hasInProgressAttempt ? "text-gray-600" : "text-gray-900"}`}>{exam.name}</h2>

                                        <div className="flex items-center gap-2 mt-3 text-sm text-gray-500">
                                            <Clock size={18} />
                                            <span>{exam.duration}</span>
                                        </div>

                                        <div className="mt-2 text-sm text-gray-600">
                                            <span>{exam.parts} phần thi</span>
                                            <span className="mx-1.5">·</span>
                                            <span>{exam.questions} câu hỏi</span>
                                        </div>
                                        <p className="mt-2 text-xs font-medium text-gray-600">
                                            Đã hoàn thành: {completedAttemptsByTest[exam.id] || 0} lượt
                                        </p>
                                    </div>

                                    <div className="mt-5">
                                        <button
                                            type="button"
                                            className="w-full py-2.5 text-[#062962] font-semibold border border-gray-400 rounded-lg cursor-pointer hover:text-white hover:bg-[#062962] transition text-sm"
                                            onClick={() => handleOpenPopup(exam)}
                                        >
                                            {hasInProgressAttempt ? "Tiếp tục" : "Làm bài"}
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
            <div className="pt-4 flex flex-wrap justify-center items-center gap-2 pb-10">
                <button
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage(currentPage - 1)}
                    className="px-4 py-2 border rounded-lg disabled:opacity-40 cursor-pointer"
                >Trước</button>

                {Array.from({ length: totalPages }, (_, index) => (
                    <button
                        key={index}
                        onClick={() => setCurrentPage(index + 1)}
                        className={`px-4 py-2 border rounded-lg cursor-pointer ${currentPage === index + 1
                            ? "bg-[#062962] text-white"
                            : "bg-white text-black hover:bg-gray-200"
                            }`}
                    >
                        {index + 1}
                    </button>
                ))}

                <button
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage(currentPage + 1)}
                    className="px-4 py-2 border rounded-lg disabled:opacity-40 cursor-pointer"
                >Sau</button>
            </div>

        </div>
    );
}
