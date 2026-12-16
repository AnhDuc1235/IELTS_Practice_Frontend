export type AnnotationType = 'HIGHLIGHT' | 'NOTE';

// Dạng annotation dùng trong UI. clientId chỉ có ở frontend (làm key, server không cần).
export type AnnotationItem = {
  clientId: string;
  partId: string;
  // Vùng chứa trong part: 'main' (mặc định: đoạn văn / khối chính), 'questions' (cột câu hỏi),
  // 'g-<groupId>' (hướng dẫn của nhóm câu), 'q-<questionId>' (chữ của 1 câu hỏi)
  zone: string;
  type: AnnotationType;
  startOffset: number; // vị trí ký tự trong nội dung part (đã sanitize)
  endOffset: number;
  selectedText: string; // tối đa 200 ký tự đầu của đoạn được tô
  noteText: string | null;
  color: string | null;
  // Toạ độ px. HIGHLIGHT: so với góc trên-trái khối chữ, (startX,startY) đầu vùng chọn, (endX,endY) cuối vùng chọn.
  // NOTE: so với góc trên-trái vùng bao quanh part (StickyNoteLayer), chỉ dùng (startX,startY).
  startX: number | null;
  startY: number | null;
  endX: number | null;
  endY: number | null;
};

// Dạng gửi lên server trong autosave
export type AnnotationPayload = Omit<AnnotationItem, 'clientId'>;
