import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { bookingBenefits, bookingSteps } from '../../constants/homeData';

export default function BookingSection() {
  const { user } = useAuth();
  return (
    <section id="booking" className="section section-alt booking-section">
      <div className="container booking-grid">
        <div className="booking-copy">
          <div className="eyebrow"><span aria-hidden="true">🐾</span> Đặt lịch trực tuyến</div>
          <h2>Sẵn sàng chăm sóc <span className="gradient-text">bé yêu?</span></h2>
          <p>Chỉ mất vài phút để gửi yêu cầu. Lễ tân xác nhận lịch hẹn và bác sĩ được phân công khi bé đến phòng khám.</p>
          <ul className="booking-benefits">
            {bookingBenefits.map((benefit) => <li key={benefit.title}><span aria-hidden="true">{benefit.icon}</span><div><strong>{benefit.title}</strong><small>{benefit.description}</small></div></li>)}
          </ul>
        </div>
        <div className="booking-form clay-card">
          <h3>Đặt lịch khám</h3><p>Bốn bước đơn giản:</p>
          <ol className="home-booking-steps">{bookingSteps.map((step) => <li key={step}>{step}</li>)}</ol>
          <Link className="button button-primary booking-submit" to="/portal/booking">Bắt đầu đặt lịch <span aria-hidden="true">🐾</span></Link>
          {!user && <p className="booking-hint">Chưa có tài khoản? <Link to="/auth/register">Đăng ký</Link> để lưu hồ sơ của bé và theo dõi lịch hẹn.</p>}
          {user && <p className="booking-hint">Yêu cầu mới ở trạng thái chờ xác nhận. Theo dõi trong mục <Link to="/portal/appointments">Lịch hẹn của tôi</Link>.</p>}
        </div>
      </div>
    </section>
  );
}
