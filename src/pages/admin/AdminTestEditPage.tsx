import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Check } from 'lucide-react';
import testService from '@/services/testService';
import TestPartsEditor, { TestPart, normalizeParts } from './components/TestPartsEditor';

export default function AdminTestEditPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [skill, setSkill] = useState<'Listening' | 'Reading' | 'Writing' | 'Speaking'>('Listening');
  const [category, setCategory] = useState<'academic' | 'general_training'>('academic');
  const [status, setStatus] = useState<'PUBLISHED' | 'DRAFT'>('DRAFT');
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [parts, setParts] = useState<TestPart[]>([]);
  const [isSaved, setIsSaved] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Tải chi tiết đề thi từ API
  useEffect(() => {
    if (!id) return;
    setIsLoading(true);

    testService
      .getTestById(id)
      .then((res: any) => {
        const data = res.data || res;
        if (data) {
          if (data.title) setTitle(data.title);
          if (data.skill) setSkill(data.skill);
          if (data.category) setCategory(data.category === 'GENERAL_TRAINING' ? 'general_training' : 'academic');
          if (data.status) setStatus(data.status);
          if (data.durationMinutes) setDurationMinutes(data.durationMinutes);

          if (Array.isArray(data.parts) && data.parts.length > 0) {
            setParts(normalizeParts(data.parts));
          } else {
            setParts([]);
          }
        }
      })
      .catch((err) => {
        console.error('Lỗi tải thông tin đề thi:', err);
        alert('Không tìm thấy đề thi!');
        navigate('/admin/tests');
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [id, navigate]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || isSubmitting) return;

    setIsSubmitting(true);
    try {
      await testService.updateTest(id, {
        title,
        skill: skill.toUpperCase(),
        category: category === 'general_training' ? 'GENERAL_TRAINING' : 'ACADEMIC',
        status,
        durationMinutes,
        parts: parts.length > 0 ? parts : undefined,
      });

      setIsSaved(true);
      setTimeout(() => setIsSaved(false), 2000);
    } catch {
      alert('Lưu thay đổi thất bại. Vui lòng kiểm tra lại!');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return <div className="p-12 text-center text-sm text-gray-500">Đang tải đề thi...</div>;
  }

  return (
    <div className="flex flex-col gap-6 w-full max-w-[1240px] mx-auto p-6">
      <Link to="/admin/tests" className="inline-flex items-center gap-2 text-xs font-semibold text-gray-500 hover:text-[#062962]">
        <ArrowLeft className="w-4 h-4" /> Quay lại danh sách đề thi
      </Link>

      <form onSubmit={handleSave} className="flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[#062962]">Chỉnh sửa đề thi #{id}</h1>
            <p className="text-sm text-gray-500 mt-1">Cập nhật thông tin, câu hỏi và đáp án đề thi</p>
          </div>
          <button
            type="submit"
            disabled={isSubmitting}
            className="flex items-center gap-2 px-5 py-2.5 bg-[#062962] text-white rounded-lg text-sm font-semibold hover:bg-[#093a85] cursor-pointer disabled:opacity-50"
          >
            {isSaved ? <Check className="w-4 h-4" /> : null}
            {isSaved ? 'Đã lưu thành công' : 'Lưu thay đổi'}
          </button>
        </div>

        {/* Thông tin cơ bản */}
        <div className="bg-white border border-gray-200 rounded-xl p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-3 flex flex-col gap-1.5">
            <label className="text-xs font-bold text-gray-700">Tên đề thi *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="px-3.5 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:border-[#062962]"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-gray-700">Kỹ năng</label>
            <select
              value={skill}
              onChange={(e) => setSkill(e.target.value as any)}
              className="px-3.5 py-2 border border-gray-300 rounded-lg text-sm outline-none bg-white"
            >
              <option value="Listening">Listening</option>
              <option value="Reading">Reading</option>
              <option value="Writing">Writing</option>
              <option value="Speaking">Speaking</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-gray-700">Phân loại</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as any)}
              className="px-3.5 py-2 border border-gray-300 rounded-lg text-sm outline-none bg-white"
            >
              <option value="academic">IELTS Academic</option>
              <option value="general_training">IELTS General Training</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-gray-700">Trạng thái</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as any)}
              className="px-3.5 py-2 border border-gray-300 rounded-lg text-sm outline-none bg-white"
            >
              <option value="PUBLISHED">Đã xuất bản (PUBLISHED)</option>
              <option value="DRAFT">Bản nháp (DRAFT)</option>
            </select>
          </div>
        </div>

        {/* Trình chỉnh sửa Part, Câu hỏi và Đáp án */}
        <TestPartsEditor parts={parts} onChange={setParts} skill={skill} />
      </form>
    </div>
  );
}
