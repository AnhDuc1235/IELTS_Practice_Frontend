import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Check } from 'lucide-react';
import testService from '@/services/testService';
import TestPartsEditor, { TestPart, normalizeParts } from './components/TestPartsEditor';

export default function AdminTestCreatePage() {
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [skill, setSkill] = useState<'Listening' | 'Reading' | 'Writing' | 'Speaking'>('Listening');
  const [category, setCategory] = useState<'academic' | 'general_training'>('academic');
  const [status, setStatus] = useState<'DRAFT' | 'PUBLISHED'>('DRAFT');
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [content, setContent] = useState('');
  const [parts, setParts] = useState<TestPart[]>([]);
  const [importMessage, setImportMessage] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSkillChange = (newSkill: 'Listening' | 'Reading' | 'Writing' | 'Speaking') => {
    setSkill(newSkill);
    if (newSkill === 'Listening') setDurationMinutes(30);
    else if (newSkill === 'Reading' || newSkill === 'Writing') setDurationMinutes(60);
    else if (newSkill === 'Speaking') setDurationMinutes(15);
  };

  const handleImportExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsImporting(true);
    setImportMessage('');

    try {
      const res: any = await testService.importExcel(file);
      const data = res?.data || res;
      if (data) {
        if (data.title) setTitle(data.title);
        if (data.skill) {
          const s = String(data.skill).toUpperCase();
          if (s === 'LISTENING') setSkill('Listening');
          else if (s === 'READING') setSkill('Reading');
          else if (s === 'WRITING') setSkill('Writing');
          else if (s === 'SPEAKING') setSkill('Speaking');
        }
        if (data.durationMinutes) setDurationMinutes(data.durationMinutes);
        if (data.category) {
          setCategory(String(data.category).toUpperCase().includes('GENERAL') ? 'general_training' : 'academic');
        }
        if (Array.isArray(data.parts) && data.parts.length > 0) {
          const normalized = normalizeParts(data.parts);
          setParts(normalized);
          setImportMessage(`✓ Đã nạp thành công ${normalized.length} phần thi từ file Excel!`);
        }
      }
    } catch {
      setImportMessage('X Lỗi phân tích file Excel.');
    } finally {
      setIsImporting(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await testService.createTest({
        title,
        skill: skill.toUpperCase(),
        category: category.toUpperCase(),
        status,
        durationMinutes,
        description: content,
        parts: parts.length > 0 ? parts : undefined,
      });
      setIsSaved(true);
      setTimeout(() => navigate('/admin/tests'), 1000);
    } catch (err) {
      console.error('Lỗi tạo đề thi:', err);
      alert('Tạo đề thi thất bại. Vui lòng kiểm tra lại!');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full max-w-[1000px] mx-auto pb-10">
      <Link to="/admin/tests" className="inline-flex items-center gap-2 text-xs text-[#697586] hover:text-[#062962] font-medium transition">
        <ArrowLeft className="w-4 h-4" /> <span>Quản lý đề thi</span>
      </Link>

      <div className="flex flex-col gap-1.5">
        <h1 className="font-bold text-[#062962] text-[28px] leading-tight">Tạo đề thi mới</h1>
        <p className="text-[#697586] text-sm leading-normal">Nhập thông tin hoặc tải tệp Excel để tạo nhanh toàn bộ câu hỏi.</p>
      </div>

      {isSaved && (
        <div className="p-4 bg-gray-50 border border-gray-200 rounded-[8px] flex items-center gap-2 text-sm text-gray-800 font-semibold">
          <Check className="w-5 h-5 text-gray-700" />
          <span>Tạo đề thi mới thành công! Đang chuyển hướng...</span>
        </div>
      )}

      {/* Card Import Excel Nhanh */}
      <div className="bg-white border border-gray-200 rounded-[10px] p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-gray-900">Nhập đề nhanh từ tệp Excel</h3>
          <p className="text-xs text-gray-500 mt-0.5">Tự động trích xuất các Part, câu hỏi và đáp án đúng.</p>
        </div>

        <label className="inline-flex items-center px-4 py-2 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 rounded-lg text-xs font-semibold transition cursor-pointer">
          <span>{isImporting ? 'Đang đọc...' : 'Chọn file Excel'}</span>
          <input type="file" accept=".xlsx,.xls" onChange={handleImportExcel} disabled={isImporting} className="hidden" />
        </label>
      </div>

      {importMessage && (
        <div className={`p-3 text-xs font-semibold rounded border ${importMessage.startsWith('✓') ? 'bg-gray-50 border-gray-200 text-gray-700' : 'bg-gray-50 border-gray-200 text-red-600'}`}>
          {importMessage}
        </div>
      )}

      <form onSubmit={handleSave} className="flex flex-col gap-6">
        <div className="bg-white border border-[#dfe5ee] rounded-[10px] p-6 shadow-xs flex flex-col gap-5">
          <h2 className="font-semibold text-[#202d40] text-lg">Thông tin cơ bản</h2>
          <div className="flex flex-col gap-2">
            <label className="text-xs font-semibold text-[#202d40]">Tên đề thi *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ví dụ: IELTS Cambridge 18 Test 1"
              className="h-11 px-3.5 border border-[#dfe5ee] rounded-[6px] text-sm text-[#202d40] focus:outline-none focus:border-[#062962]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div className="flex flex-col gap-2">
              <label className="text-xs font-semibold text-[#202d40]">Kỹ năng *</label>
              <select value={skill} onChange={(e) => handleSkillChange(e.target.value as any)} className="h-11 px-3.5 border border-[#dfe5ee] rounded-[6px] text-sm text-[#202d40] bg-white">
                <option value="Listening">Listening</option>
                <option value="Reading">Reading</option>
                <option value="Writing">Writing</option>
                <option value="Speaking">Speaking</option>
              </select>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-xs font-semibold text-[#202d40]">Phân loại</label>
              <select value={category} onChange={(e) => setCategory(e.target.value as any)} className="h-11 px-3.5 border border-[#dfe5ee] rounded-[6px] text-sm text-[#202d40] bg-white">
                <option value="academic">IELTS Academic</option>
                <option value="general_training">IELTS General Training</option>
              </select>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-xs font-semibold text-[#202d40]">Trạng thái</label>
              <select value={status} onChange={(e) => setStatus(e.target.value as any)} className="h-11 px-3.5 border border-[#dfe5ee] rounded-[6px] text-sm text-[#202d40] bg-white">
                <option value="DRAFT">Bản nháp</option>
                <option value="PUBLISHED">Đã xuất bản</option>
              </select>
            </div>
          </div>
        </div>

        {/* Trình chỉnh sửa Part, Câu hỏi và Đáp án */}
        <TestPartsEditor parts={parts} onChange={setParts} skill={skill} />

        <div className="flex items-center justify-end gap-3 pt-2">
          <button type="button" onClick={() => navigate('/admin/tests')} className="h-10 px-5 rounded-[6px] border border-[#dfe5ee] text-sm font-semibold text-[#202d40] hover:bg-gray-50 transition cursor-pointer">
            Hủy
          </button>
          <button type="submit" disabled={isSubmitting} className="h-10 px-6 rounded-[6px] bg-[#062962] hover:bg-[#0b3b84] text-sm font-semibold text-white transition cursor-pointer disabled:opacity-60">
            {isSubmitting ? 'Đang lưu...' : 'Lưu đề thi'}
          </button>
        </div>
      </form>
    </div>
  );
}
