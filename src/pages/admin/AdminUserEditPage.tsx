import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Check } from 'lucide-react';
import adminService from '@/services/adminService';

export default function AdminUserEditPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'USER' | 'ADMIN'>('USER');
  const [isActive, setIsActive] = useState(true);
  const [createdAt, setCreatedAt] = useState('');
  const [isSaved, setIsSaved] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!id) return;
    setIsLoading(true);

    adminService
      .getUserById(id)
      .then((res: any) => {
        const user = res.data || res;
        if (user) {
          setName(user.name || '');
          setEmail(user.email || '');
          setRole(user.role || 'USER');
          setIsActive(user.isActive ?? true);
          if (user.createdAt) {
            setCreatedAt(new Date(user.createdAt).toLocaleDateString('vi-VN'));
          }
        }
      })
      .catch((err) => {
        console.error('Lỗi tải người dùng:', err);
        alert('Không tìm thấy người dùng!');
        navigate('/admin/users');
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
      console.log('Saving user changes:', { id, role, isActive });
      await adminService.changeUserRole(id, role);
      console.log('Saving user changes:', { id, role, isActive });
      await adminService.changeUserActive(id, isActive);
      setIsSaved(true);
      setTimeout(() => navigate('/admin/users'), 1000);
    } catch {
      alert('Cập nhật người dùng thất bại. Vui lòng kiểm tra lại!');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return <div className="p-12 text-center text-sm text-gray-500">Đang tải thông tin người dùng...</div>;
  }

  return (
    <div className="flex flex-col gap-6 w-full max-w-[800px] mx-auto p-6">
      <Link to="/admin/users" className="inline-flex items-center gap-2 text-xs font-semibold text-gray-500 hover:text-[#062962]">
        <ArrowLeft className="w-4 h-4" /> Quay lại danh sách người dùng
      </Link>

      <form onSubmit={handleSave} className="bg-white border rounded-xl p-8 flex flex-col gap-6 shadow-xs">
        <div>
          <h1 className="text-2xl font-bold text-[#062962]">Chỉnh sửa người dùng</h1>
          <p className="text-xs text-gray-500 mt-1">ID: {id} {createdAt ? `· Tham gia: ${createdAt}` : ''}</p>
        </div>

        {isSaved && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded text-xs text-emerald-800 font-semibold flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600" />
            <span>Đã cập nhật thành công! Đang chuyển hướng...</span>
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-bold text-gray-700">Họ và tên</label>
          <input
            type="text"
            value={name}
            disabled
            className="px-3.5 py-2 bg-gray-50 border rounded-lg text-sm text-gray-600 outline-none"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-bold text-gray-700">Email</label>
          <input
            type="email"
            value={email}
            disabled
            className="px-3.5 py-2 bg-gray-50 border rounded-lg text-sm text-gray-600 outline-none"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-gray-700">Vai trò (Role)</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as any)}
              className="px-3.5 py-2 border rounded-lg text-sm outline-none focus:border-[#062962]"
            >
              <option value="USER">USER (Học viên)</option>
              <option value="ADMIN">ADMIN (Quản trị viên)</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-gray-700">Trạng thái tài khoản</label>
            <select
              value={isActive ? 'active' : 'inactive'}
              onChange={(e) => setIsActive(e.target.value === 'active')}
              className="px-3.5 py-2 border rounded-lg text-sm outline-none focus:border-[#062962]"
            >
              <option value="active">Hoạt động (Active)</option>
              <option value="inactive">Khóa tài khoản (Inactive)</option>
            </select>
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-2 py-2.5 px-6 bg-[#062962] text-white rounded-lg text-sm font-semibold hover:bg-[#093a85] cursor-pointer disabled:opacity-50"
        >
          {isSubmitting ? 'Đang lưu...' : 'Lưu thay đổi'}
        </button>
      </form>
    </div>
  );
}
