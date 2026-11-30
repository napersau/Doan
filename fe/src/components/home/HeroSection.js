import { Link } from 'react-router-dom';
import { heroFacts } from '../../constants/homeData';

/** Phần mở đầu: giới thiệu phòng khám và hai lối vào chính (đặt lịch, xem dịch vụ). */
export default function HeroSection() {
  return (
    <section className="hero section-shell">
      <div className="decor decor-one" /><div className="decor decor-two" /><div className="decor decor-three" />
      <div className="container hero-grid">
        <div className="hero-copy">
          <div className="eyebrow"><span aria-hidden="true">🐾</span> Phòng khám thú y PawCare</div>
          <h1>Chăm sóc trọn vẹn cho <span className="gradient-text">người bạn nhỏ</span></h1>
          <p>Khám bệnh, tiêm phòng, xét nghiệm và chẩn đoán hình ảnh cho chó, mèo tại một nơi. Đặt lịch trực tuyến, theo dõi số thứ tự và xem lại hồ sơ của bé ngay trên ứng dụng.</p>
          <div className="hero-actions">
            <Link className="button button-primary" to="/portal/booking"><span className="button-icon" aria-hidden="true">📅</span> Đặt lịch khám</Link>
            <a className="button button-secondary" href="#services">Xem dịch vụ</a>
          </div>
          <ul className="hero-facts" aria-label="Thông tin phòng khám">
            {heroFacts.map((fact) => <li key={fact.value}><strong>{fact.value}</strong><span>{fact.label}</span></li>)}
          </ul>
        </div>
        <div className="hero-visual">
          <div className="clay-card hero-photo"><img src="/images/landing/hero-dog.jpg" alt="Chú chó khỏe mạnh đang được chăm sóc" /></div>
          <div className="floating-card floating-card-top"><span className="floating-icon orange" aria-hidden="true">🩺</span><div><strong>Bác sĩ thú y</strong><span>Phụ trách trọn một lần khám</span></div></div>
          <div className="floating-card floating-card-bottom"><span className="floating-icon pink" aria-hidden="true">🧪</span><div><strong>Xét nghiệm & CĐHA</strong><span>Thực hiện ngay tại chỗ</span></div></div>
          <span className="sparkle sparkle-one" aria-hidden="true">✦</span><span className="sparkle sparkle-two" aria-hidden="true">✦</span>
        </div>
      </div>
    </section>
  );
}
