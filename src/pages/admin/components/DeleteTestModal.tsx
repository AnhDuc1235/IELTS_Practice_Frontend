import { Trash2, X } from 'lucide-react';

interface DeleteTestModalProps {
  isOpen: boolean;
  testTitle?: string;
  skill?: string;
  questionsCount?: number;
  onClose: () => void;
  onConfirm: () => void;
}

export default function DeleteTestModal({
  isOpen,
  testTitle = '',
  skill = '',
  questionsCount = 0,
  onClose,
  onConfirm,
}: DeleteTestModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white border border-[#dfe5ee] flex flex-col gap-5 p-7 rounded-[10px] max-w-[480px] w-full">
        {/* Tiêu đề & Icon cảnh báo */}
        <div className="flex items-center gap-3 w-full">
          <div className="bg-[#fff1f1] rounded-[8px] w-10 h-10 flex items-center justify-center shrink-0">
            <Trash2 className="w-5 h-5 text-[#c23f45]" />
          </div>
          <h2 className="flex-1 font-bold text-[#062962] text-[22px]">Xóa đề thi?</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-[#697586] hover:text-[#062962] p-1 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Thông tin đề thi */}
        <div className="flex flex-col gap-1.5 text-sm leading-relaxed">
          <p className="font-semibold text-[#202d40]">
            {testTitle} · {skill} · {questionsCount} câu
          </p>
          <p className="text-[#697586]">
            Đề thi sẽ bị xóa khỏi kho Learnly. Hành động này không thể hoàn tác.
          </p>
        </div>

        {/* Nút hành động */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="bg-white border border-[#dfe5ee] px-4 h-10 rounded-[6px] text-sm font-semibold text-[#202d40] hover:bg-gray-50 transition cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="bg-[#c23f45] hover:bg-[#a93238] px-5 h-10 rounded-[6px] text-sm font-semibold text-white transition cursor-pointer"
          >
            Xóa đề
          </button>
        </div>
      </div>
    </div>
  );
}

