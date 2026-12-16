import { useLocation, useSearchParams } from "react-router-dom";
import ListeningExamPage from "./exam/ListeningExamPage";
import SpeakingExamPage from "./exam/SpeakingExamPage";
import WritingExamPage from "./exam/WritingExamPage";
import ReadingExamPage from "./exam/ReadingExamPage";

// Dispatcher phòng thi IELTS: Tự động điều hướng đến đúng giao diện kỹ năng
export default function ExamPage() {
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const selectedExam = (location.state as any)?.selectedExam;
  const skill = (selectedExam?.skill || searchParams.get("skill") || "").toLowerCase();

  if (skill === "listening") return <ListeningExamPage />;
  if (skill === "speaking") return <SpeakingExamPage />;
  if (skill === "writing") return <WritingExamPage />;

  return <ReadingExamPage />;
}
