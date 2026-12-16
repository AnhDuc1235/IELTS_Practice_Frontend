import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import testService from '@/services/testService';
import ImportExcelModal from './components/ImportExcelModal';
import DeleteTestModal from './components/DeleteTestModal';

export interface TestItem {
  id: string;
  title: string;
  category: string;
  skill: string;
  questionsCount: number;
  status: 'PUBLISHED' | 'DRAFT';
  updatedAt: string;
}

export default function AdminTestListPage() {
  const navigate = useNavigate();
  const [tests, setTests] = useState<TestItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showImportModal, setShowImportModal] = useState(false);
  const [testToDelete, setTestToDelete] = useState<TestItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchTests = async () => {
    setIsLoading(true);
    try {
      const res: any = await testService.getTests({ search: searchTerm || undefined });
      const rawList = res.data || res;
      if (Array.isArray(rawList)) {
        const mapped: TestItem[] = rawList.map((t: any) => ({
          id: String(t.id),
          title: t.title || 'Đề thi không tên',
          category: t.category === 'GENERAL_TRAINING' ? 'IELTS General' : 'IELTS Academic',
          skill: t.skill || 'Listening',
          questionsCount: t.questionsCount || 40,
          status: t.status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT',
          updatedAt: t.updatedAt ? new Date(t.updatedAt).toLocaleDateString('vi-VN') : 'Mới tạo',
        }));
        setTests(mapped);
      } else {
        setTests([]);
      }
    } catch (err) {
      console.error('Lỗi tải danh sách đề thi:', err);
      setTests([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTests();
  }, [searchTerm]);

  const handleConfirmDelete = async () => {
    if (!testToDelete) return;
    try {
      await testService.deleteTest(testToDelete.id);
      setTests((prev) => prev.filter((t) => t.id !== testToDelete.id));
      setTestToDelete(null);
    } catch {
      alert('Xóa đề thi thất bại!');
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full max-w-[1240px] mx-auto p-6">
      {/* Tiêu đề & Nút hành động */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#062962]">Quản lý đề thi</h1>
          <p className="text-sm text-gray-500 mt-1">Danh sách tất cả đề thi IELTS trong hệ thống</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowImportModal(true)}
            className="px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg text-sm font-semibold hover:bg-gray-50 cursor-pointer"
          >
            Import Excel
          </button>
          <button
            onClick={() => navigate('/admin/tests/create')}
            className="px-4 py-2 bg-[#062962] text-white rounded-lg text-sm font-semibold hover:bg-[#093a85] cursor-pointer"
          >
            Thêm đề thi mới
          </button>
        </div>
      </div>

      {/* Tìm kiếm */}
      <div className="relative w-full max-w-md">
        <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Tìm kiếm theo tên đề thi..."
          className="w-full pl-10 pr-4 py-2 bg-white border border-gray-300 rounded-lg text-sm outline-none focus:border-[#062962]"
        />
      </div>

      {/* Bảng dữ liệu */}
      <div className="bg-white border rounded-xl overflow-hidden shadow-xs">
        {isLoading ? (
          <div className="p-12 text-center text-sm text-gray-500">Đang tải danh sách đề thi...</div>
        ) : tests.length === 0 ? (
          <div className="p-12 text-center text-sm text-gray-500">Không tìm thấy đề thi nào.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 border-b text-xs font-semibold text-gray-500 uppercase">
                <tr>
                  <th className="py-3 px-4">Tên đề thi</th>
                  <th className="py-3 px-4">Kỹ năng</th>
                  <th className="py-3 px-4">Số câu</th>
                  <th className="py-3 px-4">Trạng thái</th>
                  <th className="py-3 px-4">Ngày cập nhật</th>
                  <th className="py-3 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {tests.map((t) => (
                  <tr key={t.id} className="hover:bg-gray-50 transition">
                    <td className="py-3.5 px-4 font-semibold text-gray-900">{t.title}</td>
                    <td className="py-3.5 px-4 text-gray-600">{t.skill}</td>
                    <td className="py-3.5 px-4 text-gray-600">{t.questionsCount}</td>
                    <td className="py-3.5 px-4">
                      <span className={`text-xs font-semibold ${t.status === 'PUBLISHED' ? 'text-emerald-600' : 'text-gray-500'}`}>
                        {t.status === 'PUBLISHED' ? 'Đã xuất bản' : 'Bản nháp'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-gray-500 text-xs">{t.updatedAt}</td>
                    <td className="py-3.5 px-4 text-right space-x-3 text-xs font-semibold">
                      <button
                        onClick={() => navigate(`/admin/tests/${t.id}/edit`)}
                        className="text-[#062962] hover:underline cursor-pointer"
                      >
                        Sửa
                      </button>
                      <button
                        onClick={() => setTestToDelete(t)}
                        className="text-red-600 hover:underline cursor-pointer"
                      >
                        Xóa
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ImportExcelModal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
        onImportSuccess={() => fetchTests()}
      />

      <DeleteTestModal
        isOpen={Boolean(testToDelete)}
        testTitle={testToDelete?.title}
        onClose={() => setTestToDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
