import { useEffect, useState } from 'react';

type OtpVerificationOverlayProps = {
  email: string;
  message?: string;
  onClose: () => void;
  /** Gọi API xác nhận OTP. Ném lỗi để overlay hiển thị; resolve = thành công (trang cha tự đóng overlay). */
  onVerify: (otp: string) => void | Promise<void>;
  /** Gọi API gửi lại OTP. Ném lỗi (axios 429 có retryAfterSeconds) để overlay đồng bộ cooldown. */
  onResend?: () => void | Promise<void>;
  /** Thời gian chờ giữa 2 lần gửi (giây). Phải khớp OTP_RESEND_COOLDOWN của backend (60s). */
  cooldownSeconds?: number;
};

// Lấy thông báo lỗi từ axios error (backend trả { message }) hoặc Error thường
const getErrorMessage = (error: unknown, fallback: string): string => {
  const e = error as { response?: { data?: { message?: string } }; message?: string };
  return e?.response?.data?.message || e?.message || fallback;
};

export default function OtpVerificationOverlay({
  email,
  message,
  onClose,
  onVerify,
  onResend,
  cooldownSeconds = 60,
}: OtpVerificationOverlayProps) {
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  // Mốc thời gian được gửi lại tiếp theo. OTP vừa được gửi trước khi overlay mở nên bắt đầu đếm ngay.
  const [resendAt, setResendAt] = useState(() => Date.now() + cooldownSeconds * 1000);
  const [secondsLeft, setSecondsLeft] = useState(cooldownSeconds);

  // Đếm ngược dựa trên mốc thời gian (không lệch khi tab bị trình duyệt làm chậm timer)
  useEffect(() => {
    const tick = () => setSecondsLeft(Math.max(0, Math.ceil((resendAt - Date.now()) / 1000)));
    tick();
    const timer = setInterval(tick, 500);
    return () => clearInterval(timer);
  }, [resendAt]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(otp) || isVerifying) return;

    setError('');
    setInfo('');
    setIsVerifying(true);
    try {
      await onVerify(otp);
    } catch (err) {
      setError(getErrorMessage(err, 'Verification failed. Please try again.'));
      setOtp('');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    if (!onResend || secondsLeft > 0 || isResending) return;

    setError('');
    setInfo('');
    setIsResending(true);
    try {
      await onResend();
      setOtp('');
      setResendAt(Date.now() + cooldownSeconds * 1000);
      setInfo(`A new code has been sent to ${email}.`);
    } catch (err) {
      // Backend trả 429 + retryAfterSeconds khi gửi quá nhanh -> đồng bộ lại đồng hồ
      const retryAfter = (err as { response?: { data?: { retryAfterSeconds?: number } } })?.response?.data
        ?.retryAfterSeconds;
      if (retryAfter) setResendAt(Date.now() + retryAfter * 1000);
      setError(getErrorMessage(err, 'Cannot resend the code. Please try again later.'));
    } finally {
      setIsResending(false);
    }
  };

  const handleClose = () => {
    if (!isVerifying) onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={handleClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="otp-dialog-title"
        aria-describedby="otp-dialog-description"
        className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="otp-dialog-title" className="text-xl font-semibold text-gray-900">
          Verify your email
        </h2>
        <p id="otp-dialog-description" className="mt-2 text-sm text-gray-600">
          Enter the 6-digit code sent to {email}. The code expires in 5 minutes.
        </p>

        <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
          <label htmlFor="otp-code" className="block text-sm font-semibold text-gray-800">
            One-time password
          </label>
          <input
            id="otp-code"
            name="otp"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            value={otp}
            onChange={(event) => setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="000000"
            required
            autoFocus
            disabled={isVerifying}
            className="w-full border border-[#cfcfcf] px-3 py-2.5 text-center text-lg tracking-[0.5em] outline-none focus:border-[#062962] disabled:bg-gray-50"
          />

          {message && (
            <p className="text-sm text-amber-700" role="status">
              {message}
            </p>
          )}
          {info && (
            <p className="text-sm text-green-700" role="status">
              {info}
            </p>
          )}
          {error && (
            <p className="text-sm text-red-600" role="alert">
              {error}
            </p>
          )}

          {onResend && (
            <div className="flex items-center justify-between text-sm text-gray-600">
              <span>Didn&apos;t receive the code?</span>
              <button
                type="button"
                onClick={handleResend}
                disabled={secondsLeft > 0 || isResending || isVerifying}
                className="font-semibold text-[#062962] hover:underline disabled:cursor-not-allowed disabled:text-gray-400 disabled:no-underline"
              >
                {isResending ? 'Sending...' : secondsLeft > 0 ? `Resend code in ${secondsLeft}s` : 'Resend code'}
              </button>
            </div>
          )}

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={handleClose}
              disabled={isVerifying}
              className="border border-[#cfcfcf] px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={otp.length !== 6 || isVerifying}
              className="bg-[#062962] px-4 py-2 text-sm font-semibold text-white hover:bg-[#083884] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isVerifying ? 'Verifying...' : 'Verify code'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
