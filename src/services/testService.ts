import httpRequest from '@/utils/httpRequest';

export interface TestQueryParams {
  skill?: string;
  category?: string;
  search?: string;
  sort?: string;
  page?: number;
  limit?: number;
}

// Service quản lý đề thi theo api.md
const testService = {
  // Lấy danh sách đề thi học viên (GET /test)
  getStudentTests: (params?: TestQueryParams) =>
    httpRequest.get('/test', { params }),

  // Lấy danh sách đề thi (GET /tests hoặc /api/tests)
  getTests: (params?: TestQueryParams) =>
    httpRequest.get('/tests', { params }),

  // Lấy chi tiết đề thi (GET /tests/:id)
  getTestById: (id: string | number) =>
    httpRequest.get(`/tests/${id}`),

  // Tạo đề thi mới (POST /tests)
  createTest: (data: any) =>
    httpRequest.post('/tests', data),

  // Cập nhật đề thi (PUT /tests/:id)
  updateTest: (id: string | number, data: any) =>
    httpRequest.put(`/tests/${id}`, data),

  // Xóa đề thi (DELETE /tests/:id)
  deleteTest: (id: string | number) =>
    httpRequest.delete(`/tests/${id}`),

  // Import đề thi từ Excel (POST /tests/import-excel)
  importExcel: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return httpRequest.post('/tests/import-excel', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  // Link tải file Excel mẫu (GET /tests/template-excel)
  getTemplateDownloadUrl: () => {
    const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001';
    return `${baseUrl}/tests/template-excel`;
  },
};

export { testService };
export default testService;
