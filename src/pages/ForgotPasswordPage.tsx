import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import AccountSideMenu from '@/components/auth/AccountSideMenu';
import OtpVerificationOverlay from '@/components/auth/OtpVerificationOverlay';
import authService from '@/services/authService';

const MIN_PASSWORD_LENGTH = 6;

const getErrorMessage = (error: unknown, fallback: string): string => {
  const e = error as { response?: { data?: { message?: string } }; message?: string };
  return e?.response?.data?.message || e?.message || fallback;
};

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isOtpOpen, setIsOtpOpen] = useState(false);
  const [isDone, setIsDone] = useState(false);

  // Bước 1: kiểm tra form rồi gửi OTP tới email
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');

    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setIsSending(true);
    try {
      await authService.sendForgotPasswordOtp(email.trim());
      setIsOtpOpen(true);
    } catch (err) {
      setError(getErrorMessage(err, 'Cannot send OTP. Please try again later.'));
    } finally {
      setIsSending(false);
    }
  };

  // Bước 2: nhập OTP -> đặt lại mật khẩu (OTP sai thì overlay hiện lỗi, người dùng nhập lại / gửi lại)
  const handleVerify = async (otp: string) => {
    await authService.forgotPassword({ email: email.trim(), otp, password });
    setIsOtpOpen(false);
    setIsDone(true);
  };

  const handleResend = async () => {
    await authService.sendForgotPasswordOtp(email.trim());
  };

  return (
    <div className="min-h-[70vh] bg-white text-black">
      <div className="mx-auto max-w-[1180px] px-4 py-4 md:py-6">

        {/* Bố cục 2 cột giống ecommerce-guitar */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_200px]">
          <div className="border border-[#d8d8d8] bg-white p-6">
            <h1 className="text-[28px] font-semibold leading-tight md:text-[34px] text-gray-900">
              Reset Your Password
            </h1>

            <p className="mt-3 text-[15px] text-[#555]">
              Enter the e-mail address associated with your account and verify through OTP code.
            </p>

            {isDone ? (
              <div className="mt-6 space-y-5">
                <div className="border border-green-200 bg-green-50 p-4 text-[14px] text-green-800 rounded-xs" role="status">
                  Your password has been reset. You can now log in with your new password.
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="inline-flex cursor-pointer items-center justify-center gap-2 bg-[#062962] px-7 py-2.5 text-[15px] font-semibold text-white transition-colors hover:bg-[#083884] rounded-xs"
                >
                  Go to Login
                </button>
              </div>
            ) : (
              <form className="mt-6 w-full space-y-5" onSubmit={handleSubmit}>
                <div>
                  <label htmlFor="forgot-email" className="block text-[14px] font-semibold text-gray-800">
                    Email address
                  </label>
                  <input
                    id="forgot-email"
                    name="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    maxLength={254}
                    required
                    placeholder="Enter your email address"
                    className="mt-2 w-full border border-[#cfcfcf] px-3 py-2.5 text-[14px] outline-none focus:border-[#062962]"
                  />
                </div>

                <div>
                  <label htmlFor="forgot-password" className="block text-[14px] font-semibold text-gray-800">
                    New password
                  </label>
                  <input
                    id="forgot-password"
                    name="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="new-password"
                    required
                    placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
                    className="mt-2 w-full border border-[#cfcfcf] px-3 py-2.5 text-[14px] outline-none focus:border-[#062962]"
                  />
                </div>

                <div>
                  <label htmlFor="forgot-confirm-password" className="block text-[14px] font-semibold text-gray-800">
                    Confirm new password
                  </label>
                  <input
                    id="forgot-confirm-password"
                    name="confirmPassword"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    autoComplete="new-password"
                    required
                    placeholder="Re-enter your new password"
                    className="mt-2 w-full border border-[#cfcfcf] px-3 py-2.5 text-[14px] outline-none focus:border-[#062962]"
                  />
                </div>

                {error && (
                  <p className="text-[14px] text-red-600" role="alert">
                    {error}
                  </p>
                )}

                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => navigate('/login')}
                    className="inline-flex cursor-pointer items-center justify-center gap-2 bg-[#1e2227] px-7 py-2.5 text-[15px] font-semibold text-white transition-colors hover:bg-[#161b22] rounded-xs"
                  >
                    &larr; Back to Login
                  </button>
                  <button
                    type="submit"
                    disabled={isSending}
                    className="inline-flex w-52 cursor-pointer items-center justify-center gap-2 bg-[#062962] px-7 py-2.5 text-[14px] font-semibold text-white transition-colors hover:bg-[#083884] disabled:cursor-not-allowed disabled:opacity-60 rounded-xs"
                  >
                    {isSending ? 'Sending code...' : 'Send OTP'}
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Menu bên phải */}
          <AccountSideMenu active="Forgotten Password" />
        </div>

      </div>

      {isOtpOpen && (
        <OtpVerificationOverlay
          email={email.trim()}
          onClose={() => setIsOtpOpen(false)}
          onVerify={handleVerify}
          onResend={handleResend}
        />
      )}
    </div>
  );
}

export { ForgotPasswordPage };
