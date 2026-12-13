import StaffLayout from '../../layouts/StaffLayout';
import { PageHead } from '../../components/ui';
import ProcessedVisitsView from '../../components/shared/ProcessedVisitsView';

/** Lễ tân: các ca đã tiếp nhận theo khoảng ngày (thống kê, lọc theo bác sĩ / trạng thái / ca mình tiếp nhận, xuất CSV). */
export default function VisitsPage() {
  return <StaffLayout area="reception" title="Ca đã xử lý">
    <PageHead eyebrow="THỐNG KÊ" title="Ca đã xử lý">Số ca đã tiếp nhận theo ngày hoặc khoảng ngày, lọc theo bác sĩ, trạng thái hoặc ca do bạn tiếp nhận; xuất danh sách ra Excel (CSV).</PageHead>
    <ProcessedVisitsView mode="reception" detailLink={(visit) => `/reception/invoices/${visit.id}`} detailLabel="Bảng kê" />
  </StaffLayout>;
}
