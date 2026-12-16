import { Link, useSearchParams } from 'react-router-dom';

const titles: Record<string, string> = {
  login: 'Đăng nhập thành công',
  register: 'Đăng ký tài khoản',
  logout: 'Đăng xuất tài khoản',
  profile: 'Cập nhật thông tin',
  password: 'Đổi mật khẩu',
};

export default function AuthResultPage() {
  const [searchParams] = useSearchParams();

  const type = searchParams.get('type') || 'info';
  const message = searchParams.get('message') || 'Thao tác đã được thực hiện thành công.';
  const next = searchParams.get('next') || '/';

  const title = titles[type] || 'Thông báo';

  return (
    <div className="bg-[#f5f5f5] min-h-[65vh] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white border border-gray-200 rounded-xl p-8 text-center flex flex-col items-center gap-4 shadow-xs">
        <h1 className="text-2xl font-bold text-[#062962]">{title}</h1>
        <p className="text-sm text-gray-600 leading-relaxed">{message}</p>
        <Link
          to={next}
          className="mt-2 inline-block bg-[#062962] text-white px-8 py-2.5 text-sm font-semibold hover:bg-[#093a85] rounded-lg transition"
        >
          Tiếp tục
        </Link>
      </div>
    </div>
  );
}
