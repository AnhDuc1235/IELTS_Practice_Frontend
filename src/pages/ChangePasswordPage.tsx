import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import AccountSideMenu from '@/components/auth/AccountSideMenu';
import OtpVerificationOverlay from '@/components/auth/OtpVerificationOverlay';
import authService from '@/services/authService';

const MIN_PASSWORD_LENGTH = 6;

const getErrorMessage = (error: unknown, fallback: string): string => {
  const e = error as { response?: { data?: { message?: string } }; message?: string };
  return e?.response?.data?.message || e?.message || fallback;
};

export default function ChangePasswordPage() {
  const navigate = useNavigate();
  // Email của tài khoản đang đăng nhập (OTP luôn được gửi tới email này)
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isOtpOpen, setIsOtpOpen] = useState(false);
  const [isDone, setIsDone] = useState(false);

  useEffect(() => {
    let cancelled = false;
    authService
      .getProfile()
      .then((res) => {
        if (!cancelled) setEmail(res.data?.email ?? '');
      })
      .catch(() => {
        if (!cancelled) setError('Cannot load your account. Please log in again.');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Bước 1: kiểm tra mật khẩu mới rồi gửi OTP tới email tài khoản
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
      await authService.sendChangePasswordOtp();
      setIsOtpOpen(true);
    } catch (err) {
      setError(getErrorMessage(err, 'Cannot send OTP. Please try again later.'));
    } finally {
      setIsSending(false);
    }
  };

  // Bước 2: nhập OTP -> đổi mật khẩu (OTP sai thì overlay hiện lỗi, người dùng nhập lại / gửi lại)
  const handleVerify = async (otp: string) => {
    await authService.changePassword({ otp, password });
    setIsOtpOpen(false);
    setIsDone(true);
  };

  const handleResend = async () => {
    await authService.sendChangePasswordOtp();
  };

  return (
    <div className="min-h-[70vh] bg-white text-black">
      <div className="mx-auto max-w-[1180px] px-4 py-4 md:py-6">

        {/* Bố cục 2 cột giống ecommerce-guitar */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_200px]">
          <div className="border border-[#d8d8d8] bg-white p-6">
            <h1 className="text-[28px] font-semibold leading-tight text-gray-900">
              Change Password
            </h1>

            {isDone ? (
              <div className="mt-6 space-y-5">
                <div className="border border-green-200 bg-green-50 p-4 text-[14px] text-green-800 rounded-xs" role="status">
                  Your password has been changed successfully.
                </div>
              </div>
            ) : (
              <form className="mt-6 w-full space-y-5" onSubmit={handleSubmit}>
                <div>
                  <label htmlFor="change-password-email" className="block text-[14px] font-semibold text-gray-800">
                    Email address
                  </label>
                  <input
                    id="change-password-email"
                    name="email"
                    type="email"
                    value={email}
                    readOnly
                    placeholder="Loading..."
                    className="mt-2 w-full border border-[#cfcfcf] bg-gray-50 px-3 py-2.5 text-[14px] text-gray-600 outline-none"
                  />
                  <p className="mt-1 text-[12px] text-[#697586]">The verification code will be sent to this email.</p>
                </div>

                <div>
                  <label htmlFor="change-password-new" className="block text-[14px] font-semibold text-gray-800">
                    New password
                  </label>
                  <input
                    id="change-password-new"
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
                  <label htmlFor="change-password-confirm" className="block text-[14px] font-semibold text-gray-800">
                    Confirm new password
                  </label>
                  <input
                    id="change-password-confirm"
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

                <button
                  type="submit"
                  disabled={isSending || !email}
                  className="inline-flex w-52 cursor-pointer items-center justify-center gap-2 bg-[#062962] px-7 py-2.5 text-[14px] font-semibold text-white transition-colors hover:bg-[#083884] disabled:cursor-not-allowed disabled:opacity-60 rounded-xs"
                >
                  {isSending ? 'Sending code...' : 'Continue'}
                </button>
              </form>
            )}

            <button
              type="button"
              onClick={() => navigate('/account')}
              className="mt-5 inline-flex w-52 cursor-pointer items-center justify-center gap-2 border border-[#cfcfcf] px-7 py-2.5 text-[14px] font-semibold text-gray-800 transition-colors hover:bg-gray-50 rounded-xs"
            >
              &larr; Quay lại tài khoản
            </button>
          </div>

          {/* Menu bên phải */}
          <AccountSideMenu active="Password" />
        </div>

      </div>

      {isOtpOpen && (
        <OtpVerificationOverlay
          email={email}
          onClose={() => setIsOtpOpen(false)}
          onVerify={handleVerify}
          onResend={handleResend}
        />
      )}
    </div>
  );
}

export { ChangePasswordPage };
