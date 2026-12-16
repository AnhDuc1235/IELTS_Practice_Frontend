import { useState, useRef } from 'react';
import { X, FileSpreadsheet } from 'lucide-react';
import testService from '@/services/testService';

interface ImportExcelModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportSuccess?: (testData: any) => void;
}

export default function ImportExcelModal({
  isOpen,
  onClose,
  onImportSuccess,
}: ImportExcelModalProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
      setErrorMsg('');
    }
  };

  // Gọi API import-excel theo api.md (POST /tests/import-excel) và lưu vào CSDL
  const handleImport = async () => {
    if (!selectedFile) return;

    setIsUploading(true);
    setErrorMsg('');
    try {
      const res: any = await testService.importExcel(selectedFile);
      const testData = res.data || res;
      await testService.createTest(testData);
      onImportSuccess?.(testData);
      setSelectedFile(null);
      onClose();
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || err.message || 'Không thể nhập file Excel');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white border border-[#dfe5ee] flex flex-col gap-6 p-7 rounded-[10px] max-w-[540px] w-full">
        {/* Tiêu đề & nút đóng */}
        <div className="flex items-center justify-between w-full">
          <h2 className="font-bold text-[#062962] text-[22px]">Import Excel</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-[#697586] hover:text-[#062962] p-1 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-sm text-[#697586] leading-relaxed">
          Nhập đề thi từ tệp Excel theo mẫu chuẩn của Learnly.
        </p>

        {errorMsg && (
          <p className="text-xs text-red-600 bg-red-50 p-2 rounded border border-red-200">
            {errorMsg}
          </p>
        )}

        {/* Khung chọn tệp */}
        <div className="border border-[#dfe5ee] border-dashed rounded-[6px] p-6 flex flex-col items-center justify-center gap-2.5 bg-[#fbfcfd]">
          <FileSpreadsheet className="w-7 h-7 text-[#062962]" />

          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx, .xls"
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="bg-white border border-[#dfe5ee] px-4 h-10 rounded-[6px] text-sm font-semibold text-[#202d40] hover:bg-gray-50 transition cursor-pointer"
          >
            {selectedFile ? 'Đổi tệp khác' : 'Chọn tệp'}
          </button>

          {selectedFile ? (
            <p className="text-xs font-semibold text-gray-700 bg-gray-100 px-2.5 py-1 rounded">
              Đã chọn: {selectedFile.name}
            </p>
          ) : (
            <p className="text-xs text-[#697586]">Định dạng .xlsx, .xls</p>
          )}
        </div>

        <p className="text-xs text-[#697586] leading-relaxed">
          Dữ liệu sẽ mở trong editor để bạn kiểm tra và chỉnh sửa trước khi lưu. Import không tự động lưu đề.
        </p>

        {/* Hành động */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="bg-white border border-[#dfe5ee] px-4 h-10 rounded-[6px] text-sm font-semibold text-[#202d40] hover:bg-gray-50 cursor-pointer"
          >
            Hủy
          </button>

          <button
            type="button"
            disabled={!selectedFile || isUploading}
            onClick={handleImport}
            className={`px-5 h-10 rounded-[6px] text-sm font-semibold text-white transition cursor-pointer ${
              selectedFile && !isUploading
                ? 'bg-[#062962] hover:bg-[#0b3b84]'
                : 'bg-[#7b93bc] opacity-60 cursor-not-allowed'
            }`}
          >
            {isUploading ? 'Đang xử lý...' : 'Import'}
          </button>
        </div>
      </div>
    </div>
  );
}
