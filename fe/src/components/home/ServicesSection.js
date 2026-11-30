import { Link } from 'react-router-dom';
import ArrowIcon from '../common/ArrowIcon';
import SectionHeading from '../common/SectionHeading';
import { services } from '../../constants/homeData';

/** Dịch vụ điển hình (không ghi giá: giá áp dụng theo bảng giá hiện hành và được xác nhận khi thanh toán). */
export default function ServicesSection() {
  return (
    <section id="services" className="section section-alt">
      <div className="container">
        <SectionHeading icon="🩺" eyebrow="Dịch vụ của chúng tôi" description="Từ khám định kỳ đến xét nghiệm, chẩn đoán hình ảnh và điều trị, bác sĩ sẽ tư vấn dịch vụ phù hợp với tình trạng của bé.">Mọi điều tốt nhất cho <span className="gradient-text">thú cưng</span></SectionHeading>
        <div className="service-grid">
          {services.map((service) => (
            <article className="service-card" key={service.title}>
              <span className={`service-icon ${service.tone}`} aria-hidden="true">{service.icon}</span>
              <h3>{service.title}</h3><p>{service.description}</p>
              <div className="card-footer"><span className="service-note">{service.note}</span><Link to="/portal/booking">Đặt lịch <ArrowIcon /></Link></div>
            </article>
          ))}
        </div>
        <p className="section-note">Chi phí từng dịch vụ được thu ngân thông báo và xác nhận với bạn trước khi thanh toán.</p>
      </div>
    </section>
  );
}
