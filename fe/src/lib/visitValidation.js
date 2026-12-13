import { todayIso } from './format';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Kiểm tra phần kết luận trước khi chốt ca (Bác sĩ):
 * - chẩn đoán xác định bắt buộc (backend chặn bằng CLIN_1307);
 * - ngày tái khám không bắt buộc, nhưng nếu có thì không được ở quá khứ (so với ngày hôm nay theo giờ phòng khám).
 * Trả về đối tượng lỗi theo tên trường; rỗng nghĩa là hợp lệ.
 */
export function validateConclusion(draft, today = todayIso()) {
  const errors = {};
  if (!(draft?.finalDiagnosis || '').trim()) errors.finalDiagnosis = 'Nhập chẩn đoán xác định (bắt buộc để chốt ca).';
  const followUp = draft?.followUpDate || '';
  if (followUp) {
    if (!ISO_DATE.test(followUp) || Number.isNaN(Date.parse(followUp))) errors.followUpDate = 'Ngày tái khám không hợp lệ.';
    else if (followUp < today) errors.followUpDate = 'Ngày tái khám không được ở quá khứ.';
  }
  return errors;
}
