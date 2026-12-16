import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';

export interface TestOption {
  label: string;
  content: string;
}

export interface TestAnswer {
  answerText: string;
}

export interface TestQuestion {
  id?: number | string;
  questionNo: number;
  content: string;
  points?: number;
  explanation?: string;
  options?: TestOption[];
  answers?: TestAnswer[];
}

export interface TestQuestionGroup {
  id?: number | string;
  groupNo: number;
  questionType: string;
  instruction?: string;
  sharedContent?: string;
  questions: TestQuestion[];
}

export interface TestPart {
  id?: number | string;
  partNo: number;
  title: string;
  content?: string;
  instruction?: string;
  audioUrl?: string;
  questionGroups: TestQuestionGroup[];
}

export const normalizeParts = (rawParts: any[]): TestPart[] => {
  if (!Array.isArray(rawParts) || rawParts.length === 0) return [];
  return rawParts.map((p, pIdx) => {
    let groups: TestQuestionGroup[] = [];
    if (Array.isArray(p.questionGroups) && p.questionGroups.length > 0) {
      groups = p.questionGroups.map((g: any, gIdx: number) => ({
        id: g.id || `g_${pIdx}_${gIdx}`,
        groupNo: g.groupNo || gIdx + 1,
        questionType: g.questionType || 'FILL_BLANK',
        instruction: g.instruction || '',
        sharedContent: g.sharedContent || '',
        questions: Array.isArray(g.questions)
          ? g.questions.map((q: any, qIdx: number) => ({
              id: q.id || `q_${pIdx}_${gIdx}_${qIdx}`,
              questionNo: q.questionNo || qIdx + 1,
              content: q.content || '',
              points: q.points || 1,
              explanation: q.explanation || '',
              options: Array.isArray(q.options) ? q.options : [],
              answers: Array.isArray(q.answers) && q.answers.length > 0
                ? q.answers
                : q.answerText
                ? [{ answerText: q.answerText }]
                : [],
            }))
          : [],
      }));
    } else if (Array.isArray(p.questions) && p.questions.length > 0) {
      groups = [
        {
          groupNo: 1,
          questionType: 'FILL_BLANK',
          questions: p.questions.map((q: any, qIdx: number) => ({
            id: q.id || `q_${pIdx}_${qIdx}`,
            questionNo: q.questionNo || qIdx + 1,
            content: q.content || '',
            points: q.points || 1,
            explanation: q.explanation || '',
            options: Array.isArray(q.options) ? q.options : [],
            answers: Array.isArray(q.answers) && q.answers.length > 0
              ? q.answers
              : q.answerText
              ? [{ answerText: q.answerText }]
              : [],
          })),
        },
      ];
    } else {
      groups = [{ groupNo: 1, questionType: 'FILL_BLANK', questions: [] }];
    }

    return {
      id: p.id || `part_${pIdx + 1}`,
      partNo: p.partNo || pIdx + 1,
      title: p.title || `Part ${pIdx + 1}`,
      content: p.content || '',
      instruction: p.instruction || '',
      audioUrl: p.audioUrl || '',
      questionGroups: groups,
    };
  });
};

interface TestPartsEditorProps {
  parts: TestPart[];
  onChange: (parts: TestPart[]) => void;
  skill: 'Listening' | 'Reading' | 'Writing' | 'Speaking';
}

export default function TestPartsEditor({ parts, onChange, skill }: TestPartsEditorProps) {
  const [activePartIndex, setActivePartIndex] = useState(0);

  const activePart = parts[activePartIndex] || parts[0];

  const updateActivePart = (updater: (part: TestPart) => TestPart) => {
    const updated = [...parts];
    if (updated[activePartIndex]) {
      updated[activePartIndex] = updater(updated[activePartIndex]);
      onChange(updated);
    }
  };

  const handleAddPart = () => {
    const newPartNo = parts.length + 1;
    const newPart: TestPart = {
      id: `new_part_${Date.now()}`,
      partNo: newPartNo,
      title: skill === 'Writing' ? `Task ${newPartNo}` : `Part ${newPartNo}`,
      content: '',
      audioUrl: '',
      questionGroups: [
        {
          groupNo: 1,
          questionType: skill === 'Writing' ? 'ESSAY' : skill === 'Speaking' ? 'SPEAKING' : 'FILL_BLANK',
          questions: [],
        },
      ],
    };
    onChange([...parts, newPart]);
    setActivePartIndex(parts.length);
  };

  const handleDeletePart = (pIdx: number) => {
    if (parts.length <= 1) {
      alert('Đề thi phải có ít nhất 1 phần thi!');
      return;
    }
    const updated = parts.filter((_, idx) => idx !== pIdx);
    onChange(updated);
    setActivePartIndex(Math.max(0, pIdx - 1));
  };

  const handleAddQuestion = () => {
    if (!activePart) return;
    updateActivePart((p) => {
      const groups = [...p.questionGroups];
      if (groups.length === 0) {
        groups.push({
          groupNo: 1,
          questionType: skill === 'Writing' ? 'ESSAY' : 'FILL_BLANK',
          questions: [],
        });
      }

      // Tính số câu hỏi tiếp theo
      let totalQuestions = 0;
      parts.forEach((part) => {
        part.questionGroups.forEach((g) => {
          totalQuestions += g.questions.length;
        });
      });

      const nextNo = totalQuestions + 1;
      const targetGroup = { ...groups[0] };
      targetGroup.questions = [
        ...targetGroup.questions,
        {
          id: `new_q_${Date.now()}`,
          questionNo: nextNo,
          content: '',
          points: 1,
          options: targetGroup.questionType.includes('MCQ') ? [
            { label: 'A', content: '' },
            { label: 'B', content: '' },
            { label: 'C', content: '' },
            { label: 'D', content: '' },
          ] : [],
          answers: [{ answerText: '' }],
        },
      ];
      groups[0] = targetGroup;
      return { ...p, questionGroups: groups };
    });
  };

  const handleUpdateQuestion = (
    gIdx: number,
    qIdx: number,
    field: 'content' | 'answerText' | 'questionType',
    value: any
  ) => {
    updateActivePart((p) => {
      const groups = [...p.questionGroups];
      const group = { ...groups[gIdx] };
      const questions = [...group.questions];
      const q = { ...questions[qIdx] };

      if (field === 'content') {
        q.content = value;
      } else if (field === 'answerText') {
        q.answers = [{ answerText: value }];
      } else if (field === 'questionType') {
        group.questionType = value;
        if (value.includes('MCQ') && (!q.options || q.options.length === 0)) {
          q.options = [
            { label: 'A', content: '' },
            { label: 'B', content: '' },
            { label: 'C', content: '' },
            { label: 'D', content: '' },
          ];
        }
      }

      questions[qIdx] = q;
      group.questions = questions;
      groups[gIdx] = group;
      return { ...p, questionGroups: groups };
    });
  };

  const handleUpdateOption = (gIdx: number, qIdx: number, optIdx: number, content: string) => {
    updateActivePart((p) => {
      const groups = [...p.questionGroups];
      const group = { ...groups[gIdx] };
      const questions = [...group.questions];
      const q = { ...questions[qIdx] };
      const options = [...(q.options || [])];

      if (options[optIdx]) {
        options[optIdx] = { ...options[optIdx], content };
      }
      q.options = options;
      questions[qIdx] = q;
      group.questions = questions;
      groups[gIdx] = group;
      return { ...p, questionGroups: groups };
    });
  };

  const handleAddOption = (gIdx: number, qIdx: number) => {
    updateActivePart((p) => {
      const groups = [...p.questionGroups];
      const group = { ...groups[gIdx] };
      const questions = [...group.questions];
      const q = { ...questions[qIdx] };
      const options = [...(q.options || [])];
      const nextLabel = String.fromCharCode(65 + options.length);
      options.push({ label: nextLabel, content: '' });
      q.options = options;
      questions[qIdx] = q;
      group.questions = questions;
      groups[gIdx] = group;
      return { ...p, questionGroups: groups };
    });
  };

  const handleDeleteQuestion = (gIdx: number, qIdx: number) => {
    updateActivePart((p) => {
      const groups = [...p.questionGroups];
      const group = { ...groups[gIdx] };
      group.questions = group.questions.filter((_, idx) => idx !== qIdx);
      groups[gIdx] = group;
      return { ...p, questionGroups: groups };
    });
  };

  if (!parts || parts.length === 0) {
    return (
      <div className="bg-white border border-gray-200 rounded-xl p-6 text-center text-sm text-gray-500">
        Chưa có phần thi nào. Hãy nạp file Excel hoặc bấm{' '}
        <button
          type="button"
          onClick={handleAddPart}
          className="text-[#062962] font-semibold underline cursor-pointer"
        >
          Thêm phần thi mới
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-6 flex flex-col gap-6">
      {/* 1. Part Tabs Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 pb-4">
        <div className="flex flex-wrap items-center gap-2">
          {parts.map((p, idx) => (
            <button
              key={p.id || idx}
              type="button"
              onClick={() => setActivePartIndex(idx)}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                activePartIndex === idx
                  ? 'bg-[#062962] text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {p.title || (skill === 'Writing' ? `Task ${idx + 1}` : `Part ${idx + 1}`)}
            </button>
          ))}
          <button
            type="button"
            onClick={handleAddPart}
            className="px-3 py-2 border border-gray-300 text-gray-700 rounded-lg text-xs font-semibold hover:bg-gray-50 transition cursor-pointer flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Thêm phần thi</span>
          </button>
        </div>

        {parts.length > 1 && (
          <button
            type="button"
            onClick={() => handleDeletePart(activePartIndex)}
            className="text-xs text-red-600 hover:underline cursor-pointer"
          >
            Xóa phần thi này
          </button>
        )}
      </div>

      {activePart && (
        <div className="flex flex-col gap-5">
          {/* 2. Part General Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-gray-700">Tên phần thi</label>
              <input
                type="text"
                value={activePart.title}
                onChange={(e) => updateActivePart((p) => ({ ...p, title: e.target.value }))}
                placeholder="Ví dụ: Part 1 · Conversation"
                className="px-3 py-2 border border-gray-300 rounded-lg text-xs outline-none focus:border-[#062962]"
              />
            </div>

            {skill === 'Listening' && (
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-gray-700">Audio URL phần thi</label>
                <input
                  type="text"
                  value={activePart.audioUrl || ''}
                  onChange={(e) => updateActivePart((p) => ({ ...p, audioUrl: e.target.value }))}
                  placeholder="https://domain.com/audio/part1.mp3"
                  className="px-3 py-2 border border-gray-300 rounded-lg text-xs outline-none focus:border-[#062962]"
                />
              </div>
            )}
          </div>

          {(skill === 'Reading' || skill === 'Writing' || skill === 'Speaking') && (
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-gray-700">
                {skill === 'Reading'
                  ? 'Đoạn văn bài đọc (Passage Content)'
                  : skill === 'Writing'
                  ? 'Đề bài và hướng dẫn (Task Prompt)'
                  : 'Chủ đề và câu hỏi gợi ý (Speaking Topic / Cue Card)'}
              </label>
              <textarea
                rows={5}
                value={activePart.content || ''}
                onChange={(e) => updateActivePart((p) => ({ ...p, content: e.target.value }))}
                placeholder="Nhập nội dung bài đọc hoặc đề bài chi tiết..."
                className="p-3 border border-gray-300 rounded-lg text-xs outline-none focus:border-[#062962]"
              />
            </div>
          )}

          {/* 3. Danh sách câu hỏi trong Part */}
          <div className="flex flex-col gap-4 pt-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-gray-900">
                Câu hỏi & Đáp án đúng (
                {activePart.questionGroups.reduce((acc, g) => acc + g.questions.length, 0)} câu)
              </h3>
              <button
                type="button"
                onClick={handleAddQuestion}
                className="px-3 py-1.5 bg-[#062962] text-white rounded-lg text-xs font-semibold hover:bg-[#093a85] transition cursor-pointer flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" /> Thêm câu hỏi
              </button>
            </div>

            <div className="flex flex-col gap-3">
              {activePart.questionGroups.map((group, gIdx) =>
                group.questions.map((q, qIdx) => (
                  <div
                    key={q.id || `${gIdx}_${qIdx}`}
                    className="p-4 border border-gray-200 rounded-lg bg-gray-50 flex flex-col gap-3"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-[#062962] text-white text-xs font-bold flex items-center justify-center shrink-0">
                          {q.questionNo}
                        </span>
                        <select
                          value={group.questionType}
                          onChange={(e) =>
                            handleUpdateQuestion(gIdx, qIdx, 'questionType', e.target.value)
                          }
                          className="px-2 py-1 bg-white border border-gray-300 rounded text-xs outline-none font-medium"
                        >
                          <option value="FILL_BLANK">Điền từ (FILL_BLANK)</option>
                          <option value="MCQ_SINGLE">Trắc nghiệm 1 đáp án (MCQ_SINGLE)</option>
                          <option value="MCQ_MULTI">Trắc nghiệm nhiều đáp án (MCQ_MULTI)</option>
                          <option value="TRUE_FALSE_NG">Đúng / Sai / Không có (TRUE_FALSE_NG)</option>
                          <option value="YES_NO_NG">Yes / No / Not Given (YES_NO_NG)</option>
                          <option value="MATCHING">Nối thông tin (MATCHING)</option>
                          <option value="ESSAY">Viết bài luận (ESSAY)</option>
                          <option value="SPEAKING">Nói (SPEAKING)</option>
                        </select>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeleteQuestion(gIdx, qIdx)}
                        className="text-gray-400 hover:text-red-600 cursor-pointer p-1"
                        title="Xóa câu hỏi"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Nội dung câu hỏi */}
                    <div className="flex flex-col gap-1">
                      <label className="text-[11px] font-semibold text-gray-600">
                        Nội dung câu hỏi / Đề bài
                      </label>
                      <input
                        type="text"
                        value={q.content}
                        onChange={(e) =>
                          handleUpdateQuestion(gIdx, qIdx, 'content', e.target.value)
                        }
                        placeholder="Nội dung câu hỏi..."
                        className="px-3 py-1.5 bg-white border border-gray-300 rounded text-xs outline-none focus:border-[#062962]"
                      />
                    </div>

                    {/* Các lựa chọn Options nếu có */}
                    {Array.isArray(q.options) && q.options.length > 0 && (
                      <div className="flex flex-col gap-2 pl-2 border-l-2 border-gray-200">
                        <label className="text-[11px] font-semibold text-gray-600">
                          Các lựa chọn trắc nghiệm (Options)
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {q.options.map((opt, optIdx) => (
                            <div key={optIdx} className="flex items-center gap-1.5">
                              <span className="text-xs font-bold text-gray-700 w-4">
                                {opt.label}.
                              </span>
                              <input
                                type="text"
                                value={opt.content}
                                onChange={(e) =>
                                  handleUpdateOption(gIdx, qIdx, optIdx, e.target.value)
                                }
                                placeholder={`Nội dung lựa chọn ${opt.label}...`}
                                className="flex-1 px-2.5 py-1 bg-white border border-gray-300 rounded text-xs outline-none focus:border-[#062962]"
                              />
                            </div>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleAddOption(gIdx, qIdx)}
                          className="self-start text-[11px] text-[#062962] font-semibold hover:underline cursor-pointer"
                        >
                          + Thêm lựa chọn
                        </button>
                      </div>
                    )}

                    {/* Đáp án đúng */}
                    <div className="flex flex-col gap-1">
                      <label className="text-[11px] font-semibold text-gray-700">
                        Đáp án đúng (Answer)
                      </label>
                      <input
                        type="text"
                        value={q.answers?.[0]?.answerText || ''}
                        onChange={(e) =>
                          handleUpdateQuestion(gIdx, qIdx, 'answerText', e.target.value)
                        }
                        placeholder="Ví dụ: B hoặc 24th April hoặc TRUE..."
                        className="px-3 py-1.5 bg-white border border-gray-300 rounded text-xs outline-none focus:border-[#062962] font-semibold text-gray-900"
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
