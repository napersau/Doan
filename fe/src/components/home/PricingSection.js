import SectionHeading from '../common/SectionHeading';
import { processSteps } from '../../constants/homeData';

/**
 * Quy trình khám và thanh toán minh bạch (thay cho bảng giá cố định trước đây): mỗi khoản được lập hóa đơn riêng khi chỉ định và chỉ thu
 * khi bạn xác nhận, nên trang chủ giới thiệu QUY TRÌNH thay vì niêm yết giá.
 */
export default function PricingSection() {
  return (
    <section id="process" className="section">
      <div className="container">
        <SectionHeading icon="🧭" eyebrow="Quy trình khám" description="Sáu bước rõ ràng từ lúc đặt lịch đến khi nhận kết quả. Bạn luôn biết bé đang ở bước nào và mình sẽ thanh toán khoản gì.">Một lần khám <span className="gradient-text">diễn ra thế nào?</span></SectionHeading>
        <ol className="process-grid">
          {processSteps.map((step, index) => (
            <li className="process-card" key={step.title}>
              <span className="process-number" aria-hidden="true">{index + 1}</span>
              <h3>{step.title}</h3><p>{step.description}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
