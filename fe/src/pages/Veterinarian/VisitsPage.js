import StaffLayout from '../../layouts/StaffLayout';
import { PageHead } from '../../components/ui';
import ProcessedVisitsView from '../../components/shared/ProcessedVisitsView';

/** Bác sĩ: các ca mình phụ trách theo khoảng ngày (thống kê, lọc trạng thái, xuất CSV). */
export default function VisitsPage() {
  return <StaffLayout area="vet" title="Ca đã khám">
    <PageHead eyebrow="THỐNG KÊ" title="Ca đã khám">Các ca bạn phụ trách theo ngày hoặc khoảng ngày tiếp nhận: số ca hoàn tất, đang xử lý, đã hủy; mở lại hồ sơ hoặc xuất danh sách ra Excel (CSV).</PageHead>
    <ProcessedVisitsView mode="vet" detailLink={(visit) => `/vet/visits/${visit.id}`} detailLabel="Hồ sơ" />
  </StaffLayout>;
}
