import httpRequest from '@/utils/httpRequest';
import { TApiResponse } from '@/type/auth';

export interface UserApiItem {
  id: string | number;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  role: 'USER' | 'ADMIN';
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface UserListResponse {
  data: UserApiItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Service quản trị theo api.md
const adminService = {
  // Lấy danh sách người dùng (GET /user)
  getUsers: (params?: { page?: number; limit?: number; search?: string; sort?: 'asc' | 'desc' }) =>
    httpRequest.get<any, TApiResponse<UserApiItem[]> & { pagination?: UserListResponse['pagination'] }>(
      '/user',
      { params }
    ),

  // Lấy chi tiết người dùng (GET /user/:id)
  getUserById: (id: string | number) =>
    httpRequest.get<any, TApiResponse<UserApiItem>>(`/user/${id}`),

  // Đổi role người dùng (PUT /user/:id/change-role)
  changeUserRole: (id: string | number, role: 'USER' | 'ADMIN') =>
    httpRequest.put<any, TApiResponse>(`/user/${id}/change-role`, { role }),

  // Đổi trạng thái hoạt động (PUT /user/:id/change-active)
  changeUserActive: (id: string | number, isActive: boolean) =>
    httpRequest.put<any, TApiResponse>(`/user/${id}/change-active`, { isActive }),

  // Upload file hình ảnh (POST /upload)
  uploadFile: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return httpRequest.post<any, TApiResponse & { url?: string }>('/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

export { adminService };
export default adminService;

