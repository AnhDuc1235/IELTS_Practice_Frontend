import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import adminService, { UserApiItem } from '@/services/adminService';

export default function AdminUserListPage() {
  const navigate = useNavigate();
  const [users, setUsers] = useState<UserApiItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalUsers, setTotalUsers] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  // Tải danh sách người dùng từ API
  useEffect(() => {
    setIsLoading(true);
    adminService
      .getUsers({ page: currentPage, limit: 10, search: searchTerm || undefined })
      .then((res: any) => {
        const list = res.data || res;
        if (Array.isArray(list)) {
          setUsers(list);
          setTotalUsers(res.pagination?.total || list.length);
        } else {
          setUsers([]);
        }
      })
      .catch((err) => {
        console.error('Lỗi tải danh sách người dùng:', err);
        setUsers([]);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [currentPage, searchTerm]);

  return (
    <div className="flex flex-col gap-6 w-full max-w-[1240px] mx-auto p-6">
      <div>
        <h1 className="text-2xl font-bold text-[#062962]">Quản lý người dùng</h1>
        <p className="text-sm text-gray-500 mt-1">Danh sách tài khoản học viên và quản trị viên</p>
      </div>

      {/* Tìm kiếm */}
      <div className="relative w-full max-w-md">
        <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setCurrentPage(1);
          }}
          placeholder="Tìm theo tên hoặc email..."
          className="w-full pl-10 pr-4 py-2 bg-white border border-gray-300 rounded-lg text-sm outline-none focus:border-[#062962]"
        />
      </div>

      {/* Bảng dữ liệu */}
      <div className="bg-white border rounded-xl overflow-hidden shadow-xs">
        {isLoading ? (
          <div className="p-12 text-center text-sm text-gray-500">Đang tải danh sách người dùng...</div>
        ) : users.length === 0 ? (
          <div className="p-12 text-center text-sm text-gray-500">Không tìm thấy người dùng nào.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 border-b text-xs font-semibold text-gray-500 uppercase">
                <tr>
                  <th className="py-3 px-4">Họ và tên</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Vai trò</th>
                  <th className="py-3 px-4">Trạng thái</th>
                  <th className="py-3 px-4">Ngày tham gia</th>
                  <th className="py-3 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-gray-50 transition">
                    <td className="py-3.5 px-4 font-semibold text-gray-900">{u.name}</td>
                    <td className="py-3.5 px-4 text-gray-600">{u.email}</td>
                    <td className="py-3.5 px-4">
                      <span className="text-xs font-semibold text-gray-700">
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`text-xs font-semibold ${u.isActive ? 'text-emerald-600' : 'text-red-600'}`}>
                        {u.isActive ? 'Hoạt động' : 'Bị khóa'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-gray-500 text-xs">
                      {u.createdAt ? new Date(u.createdAt).toLocaleDateString('vi-VN') : ''}
                    </td>
                    <td className="py-3.5 px-4 text-right text-xs font-semibold">
                      <button
                        onClick={() => navigate(`/admin/users/${u.id}/edit`)}
                        className="text-[#062962] hover:underline cursor-pointer"
                      >
                        Sửa
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Phân trang đơn giản */}
      {totalUsers > 10 && (
        <div className="flex items-center justify-between text-xs text-gray-500 pt-2">
          <span>Tổng số {totalUsers} người dùng</span>
          <div className="flex gap-2">
            <button
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1 border rounded disabled:opacity-40"
            >
              Trang trước
            </button>
            <span className="py-1 px-2 font-semibold text-gray-800">Trang {currentPage}</span>
            <button
              disabled={currentPage * 10 >= totalUsers}
              onClick={() => setCurrentPage((p) => p + 1)}
              className="px-3 py-1 border rounded disabled:opacity-40"
            >
              Trang sau
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
