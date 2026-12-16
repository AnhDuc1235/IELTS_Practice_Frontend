import { Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from '@/layouts/MainLayout/MainLayout';
import HomePage from '@/pages/HomePage';
import LoginPage from '@/pages/LoginPage';
import RegisterPage from '@/pages/RegisterPage';
import ProfilePage from '@/pages/ProfilePage';
import EditProfilePage from '@/pages/EditProfilePage';
import ChangePasswordPage from '@/pages/ChangePasswordPage';
import ForgotPasswordPage from '@/pages/ForgotPasswordPage';
import AuthResultPage from '@/pages/AuthResultPage';
import LogoutPage from '@/pages/LogoutPage';
import TestListPage from '@/pages/TestListPage';
import TestDetailPage from '@/pages/TestDetailPage';
import ExamPage from '@/pages/ExamPage';
import ListeningExamPage from '@/pages/exam/ListeningExamPage';
import SpeakingExamPage from '@/pages/exam/SpeakingExamPage';
import WritingExamPage from '@/pages/exam/WritingExamPage';
import ReadingExamPage from '@/pages/exam/ReadingExamPage';
import ListeningResultPage from '@/pages/exam/ListeningResultPage';
import SpeakingResultPage from '@/pages/exam/SpeakingResultPage';
import WritingResultPage from '@/pages/exam/WritingResultPage';
import ResultPage from '@/pages/ResultPage';
import ReviewPage from '@/pages/ReviewPage';
import HistoryPage from '@/pages/HistoryPage';
import AdminLayout from '@/layouts/AdminLayout/AdminLayout';
import AdminUserListPage from '@/pages/admin/AdminUserListPage';
import AdminUserEditPage from '@/pages/admin/AdminUserEditPage';
import AdminTestListPage from '@/pages/admin/AdminTestListPage';
import AdminTestCreatePage from '@/pages/admin/AdminTestCreatePage';
import AdminTestEditPage from '@/pages/admin/AdminTestEditPage';
import GoogleOAuthCallbackHandler from '@/components/auth/GoogleOAuthCallbackHandler';
import ProtectedRoute from '@/components/common/ProtectedRoute';
import GuestRoute from '@/components/common/GuestRoute';

export default function App() {
  return (
    <div>
      {/* Tự động bắt callback mã OAuth từ Google (?code=...) */}
      <GoogleOAuthCallbackHandler />

      <Routes>
        {/* 1. Các trang làm bài thi IELTS - Độc lập, Bắt buộc đăng nhập */}
        <Route element={<ProtectedRoute />}>
          <Route path="/exam" element={<ExamPage />} />
          <Route path="/exam/:attemptId" element={<ExamPage />} />
          <Route path="/exam/reading" element={<ReadingExamPage />} />
          <Route path="/exam/reading/:attemptId" element={<ReadingExamPage />} />
          <Route path="/exam/listening" element={<ListeningExamPage />} />
          <Route path="/exam/listening/:attemptId" element={<ListeningExamPage />} />
          <Route path="/exam/speaking" element={<SpeakingExamPage />} />
          <Route path="/exam/speaking/:attemptId" element={<SpeakingExamPage />} />
          <Route path="/exam/writing" element={<WritingExamPage />} />
          <Route path="/exam/writing/:attemptId" element={<WritingExamPage />} />
        </Route>

        {/* 2. Cụm trang web có MainLayout (Header & Footer dùng chung theo Figma) */}
        <Route element={<MainLayout />}>
          {/* Trang công khai (Public) */}
          <Route path="/" element={<HomePage />} />
          <Route path="/tests" element={<TestListPage />} />
          <Route path="/tests/:id" element={<TestDetailPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/auth/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/auth/result" element={<AuthResultPage />} />
          <Route path="/logout" element={<LogoutPage />} />

          {/* Middleware cho khách: Nếu ĐÃ có token trong Cookie thì đá vào /account */}
          <Route element={<GuestRoute />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/auth/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/auth/register" element={<RegisterPage />} />
          </Route>

          {/* Middleware bảo vệ (ProtectedRoute - Bắt buộc đăng nhập) */}
          <Route element={<ProtectedRoute />}>
            <Route path="/account" element={<ProfilePage />} />
            <Route path="/profile" element={<Navigate to="/account" replace />} />
            <Route path="/account/edit" element={<EditProfilePage />} />
            <Route path="/profile/edit" element={<Navigate to="/account/edit" replace />} />
            <Route path="/account/change-password" element={<ChangePasswordPage />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/result/:attemptId" element={<ResultPage />} />
            <Route path="/review/:attemptId" element={<ReviewPage />} />

            {/* Trang kết quả thi chuyên biệt */}
            <Route path="/exam/listening/result" element={<ListeningResultPage />} />
            <Route path="/exam/listening/result/:attemptId" element={<ListeningResultPage />} />
            <Route path="/exam/speaking/result" element={<SpeakingResultPage />} />
            <Route path="/exam/speaking/result/:attemptId" element={<SpeakingResultPage />} />
            <Route path="/exam/writing/result" element={<WritingResultPage />} />
            <Route path="/exam/writing/result/:attemptId" element={<WritingResultPage />} />
          </Route>
        </Route>

        {/* 3. Cụm trang Admin Quản trị hệ thống (Layout riêng, Bắt buộc đăng nhập) */}
        <Route element={<ProtectedRoute />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Navigate to="/admin/users" replace />} />
            <Route path="users" element={<AdminUserListPage />} />
            <Route path="users/:id/edit" element={<AdminUserEditPage />} />
            <Route path="tests" element={<AdminTestListPage />} />
            <Route path="tests/create" element={<AdminTestCreatePage />} />
            <Route path="tests/:id/edit" element={<AdminTestEditPage />} />
          </Route>
        </Route>
      </Routes>
    </div>
  );
}
