import httpRequest from '@/utils/httpRequest';
import { TApiResponse, TAuthTokens, TUser } from '@/type/auth';

// Các API theo api.md.
// httpRequest đã trả về response.data nên kiểu trả về khai báo là TApiResponse<...>.
// Refresh token do interceptor trong httpRequest tự xử lý.
const authService = {
  register: (data: { name: string; email: string; password: string }) =>
    httpRequest.post<any, TApiResponse>('/auth/register', data),

  login: (data: { email: string; password: string }) =>
    httpRequest.post<any, TApiResponse<TAuthTokens>>('/auth/login', data),

  // Đổi code của Google OAuth lấy token của hệ thống
  googleLogin: (code: string) =>
    httpRequest.post<any, TApiResponse<TAuthTokens>>('/auth/google/login', { code }),

  logout: () => httpRequest.delete<any, TApiResponse>('/auth/logout'),

  getProfile: () => httpRequest.get<any, TApiResponse<TUser>>('/profile'),

  // --- OTP qua email / đổi & quên mật khẩu ---
  // Đã đăng nhập: gửi OTP tới email của tài khoản hiện tại
  sendChangePasswordOtp: () => httpRequest.post<any, TApiResponse>('/otp/send'),

  // Quên mật khẩu: gửi OTP tới email nhập vào
  sendForgotPasswordOtp: (email: string) =>
    httpRequest.post<any, TApiResponse>('/otp/forgot-email', { email }),

  changePassword: (data: { otp: string; password: string }) =>
    httpRequest.patch<any, TApiResponse>('/auth/change-password', data),

  forgotPassword: (data: { email: string; otp: string; password: string }) =>
    httpRequest.patch<any, TApiResponse>('/auth/forgot-password', data),

  updateProfile: (data: Partial<TUser>) =>
    httpRequest.patch<any, TApiResponse<TUser>>('/profile', data),
};

export { authService };
export default authService;
