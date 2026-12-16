import { useState, useEffect, useRef } from 'react';
import { useSearchParams, useNavigate, useLocation } from 'react-router-dom';
import { useExamAutosave } from '@/hooks/useExamAutosave';
import attemptService from '@/services/attemptService';
import { normalizeTimeLimitSeconds } from '@/utils/timeLimit';

const formatTimer = (seconds: number) => {
  const hours = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

export default function SpeakingExamPage() {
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
  const [questions, setQuestions] = useState<any[]>([]);
  const [activeQuestionIndex, setActiveQuestionIndex] = useState(0);
  const [recordings, setRecordings] = useState<Record<number, string>>({});
  const [timeLeft, setTimeLeft] = useState(900);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Trạng thái ghi âm
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [isUploading, setIsUploading] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<any>(null);

  const { save, disable } = useExamAutosave(attemptId, () => ({
    timeSpentSeconds: elapsedSeconds,
    currentPartNo: questions[activeQuestionIndex]?.partNo ?? 1,
    answers: Object.entries(recordings)
      .filter(([, url]) => !url.startsWith('blob:')) // skip temporary local recordings
      .map(([qId, url]) => ({ questionId: qId, audioUrl: url })),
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
        setActiveQuestionIndex(Math.max(0, (d.currentPartNo ?? 1) - 1));


        const loadedQuestions: any[] = [];
        testData?.parts?.forEach((p: any) => {
          p.questionGroups?.forEach((g: any) => {
            g.questions?.forEach((q: any) => {
              loadedQuestions.push({
                id: q.id,
                questionNo: q.questionNo || loadedQuestions.length + 1,
                partNo: p.partNo || 1,
                topicTitle: g.instruction || p.title || `Part ${p.partNo}`,
                content: q.content,
              });
            });
          });
        });
        setQuestions(loadedQuestions);

        const saved = contentRes.data?.savedAnswers || contentRes.savedAnswers;
        if (Array.isArray(saved)) {
          const restored: Record<number, string> = {};
          saved.forEach((item: any) => {
            if (item.audioUrl) restored[item.questionId] = item.audioUrl;
          });
          setRecordings(restored);
        }
      } catch (err) {
        console.error('Lỗi tải đề thi Speaking:', err);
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

  useEffect(() => {
    return () => {
      if (recordTimerRef.current) clearInterval(recordTimerRef.current);
      if (streamRef.current) streamRef.current.getTracks().forEach((track) => track.stop());
    };
  }, []);

  // 3. Ghi âm
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(chunksRef.current, { type: 'audio/webm' });
        uploadAudio(audioBlob);
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordSeconds(0);
      recordTimerRef.current = setInterval(() => setRecordSeconds((sec) => sec + 1), 1000);
    } catch {
      alert('Không thể truy cập Microphone. Vui lòng kiểm tra quyền thiết bị!');
    }
  };

  const stopRecording = () => {
    if (!mediaRecorderRef.current || !isRecording) return;
    if (recordTimerRef.current) clearInterval(recordTimerRef.current);
    mediaRecorderRef.current.stop();
    if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
    setIsRecording(false);
  };

  const uploadAudio = async (blob: Blob) => {
    const currentQ = questions[activeQuestionIndex];
    if (!currentQ) return;
    setIsUploading(true);
    try {
      const res: any = await attemptService.uploadMedia(blob, `speaking_${currentQ.id}.webm`);
      const audioUrl = res.data?.url || res.url;
      if (audioUrl) {
        setRecordings((prev) => ({ ...prev, [currentQ.id]: audioUrl }));
      }
    } catch {
      setRecordings((prev) => ({ ...prev, [currentQ.id]: URL.createObjectURL(blob) }));
    } finally {
      setIsUploading(false);
    }
  };

  // 4. Nộp bài thi
  const handleSubmit = async () => {
    if (!attemptId || isSubmitting) return;
    if (!window.confirm('Bạn có chắc chắn muốn nộp bài thi Speaking?')) return;

    setIsSubmitting(true);
    try {
      const answers = Object.entries(recordings).map(([qId, url]) => ({
        questionId: Number(qId),
        audioUrl: url,
      }));
      const res: any = await attemptService.submitAttempt(attemptId, {
        timeSpentSeconds: elapsedSeconds,
        answers,
      });
      disable();

      const finalId = res.data?.attemptId || res.attemptId || attemptId;
      navigate(`/exam/speaking/result/${finalId}`);
    } catch (err) {
      console.error('Lỗi nộp bài Speaking:', err);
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

  if (!test || questions.length === 0) {
    return <div className="min-h-screen flex items-center justify-center text-sm text-gray-500">Đang tải đề thi Speaking...</div>;
  }

  const currentQ = questions[activeQuestionIndex];
  const currentAudioUrl = currentQ ? recordings[currentQ.id] : undefined;

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {isSubmitting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-white border rounded-lg p-6 max-w-sm w-full flex flex-col items-center gap-3">
            <div className="w-10 h-10 border-4 border-[#062962] border-t-transparent rounded-full animate-spin" />
            <h3 className="font-semibold text-base text-gray-800">Đang nộp bài và chấm điểm...</h3>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="border-b px-6 py-4 flex items-center justify-between sticky top-0 bg-white z-20">
        <div>
          <h1 className="text-xl font-bold text-gray-900">{test.title}</h1>
          <p className="text-xs text-gray-500">
            IELTS Academic · Speaking · {questions.length} câu hỏi ·{' '}
            {test.durationMinutes == null
              ? 'Không giới hạn'
              : formatTimer(test.durationMinutes * 60)}
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-xl font-bold text-[#062962] tabular-nums">
            {test.durationMinutes == null ? 'Không giới hạn' : formatTimer(timeLeft)}
          </div>
          <button onClick={handleExit} className="px-3.5 py-1.5 border border-gray-300 rounded text-xs font-semibold text-gray-700 hover:bg-gray-100">
            Thoát bài thi
          </button>
          <button onClick={handleSubmit} className="px-4 py-1.5 bg-[#062962] text-white rounded text-xs font-semibold hover:bg-[#093a85]">
            Nộp bài
          </button>
        </div>
      </header>

      {/* Main layout */}
      <div className="flex-1 max-w-[1200px] w-full mx-auto p-6 grid grid-cols-1 lg:grid-cols-[1fr_260px] gap-6">
        <main className="border rounded-lg p-8 bg-white flex flex-col gap-6 items-center text-center">
          <div className="w-full text-left border-b pb-4">
            <span className="text-xs font-bold text-[#062962] bg-blue-50 px-2.5 py-1 rounded">Part {currentQ.partNo}</span>
            <h2 className="text-lg font-bold text-gray-900 mt-2">{currentQ.topicTitle}</h2>
          </div>

          <div className="text-base text-gray-800 leading-relaxed max-w-xl py-4 font-medium whitespace-pre-line">
            {currentQ.content}
          </div>

          {/* Vùng ghi âm */}
          <div className="w-full max-w-md p-6 bg-gray-50 border rounded-xl flex flex-col items-center gap-4 mt-auto">
            {isRecording ? (
              <div className="flex flex-col items-center gap-3">
                <div className="flex items-center gap-2 text-red-600 font-bold text-sm">
                  <span className="w-3 h-3 rounded-full bg-red-600 animate-pulse" />
                  Đang ghi âm ({formatTimer(recordSeconds)})
                </div>
                <button onClick={stopRecording} className="px-6 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-semibold">
                  Dừng ghi âm
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3">
                <button onClick={startRecording} className="px-6 py-2.5 bg-[#062962] hover:bg-[#093a85] text-white rounded-lg text-sm font-semibold">
                  {currentAudioUrl ? 'Ghi âm lại' : 'Bắt đầu ghi âm'}
                </button>
                {isUploading && <span className="text-xs text-gray-500">Đang lưu file âm thanh...</span>}
              </div>
            )}

            {currentAudioUrl && !isRecording && (
              <div className="w-full pt-2 border-t flex flex-col gap-1.5 items-start">
                <span className="text-xs font-semibold text-gray-600">Nghe lại câu trả lời:</span>
                <audio controls src={currentAudioUrl} className="w-full" />
              </div>
            )}
          </div>
        </main>

        {/* Sidebar câu hỏi */}
        <aside className="border rounded-lg p-5 bg-white flex flex-col gap-4 h-fit sticky top-24">
          <div className="text-xs font-bold text-gray-700 flex justify-between">
            <span>Danh sách câu hỏi</span>
            <span>{Object.keys(recordings).length}/{questions.length} câu</span>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {questions.map((q, idx) => (
              <button
                key={q.id}
                onClick={() => setActiveQuestionIndex(idx)}
                className={`h-9 rounded text-xs font-semibold border ${activeQuestionIndex === idx ? 'ring-2 ring-[#062962] border-[#062962]' : ''} ${recordings[q.id] ? 'bg-[#062962] text-white border-[#062962]' : 'border-gray-200 text-gray-700 hover:bg-gray-100'}`}
              >
                {q.questionNo}
              </button>
            ))}
          </div>

          <button onClick={handleSubmit} className="w-full py-2.5 bg-[#062962] text-white text-sm font-semibold rounded hover:bg-[#093a85] mt-2">
            Nộp bài thi
          </button>
        </aside>
      </div>
    </div>
  );
}
