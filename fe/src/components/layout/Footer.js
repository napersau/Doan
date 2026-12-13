import { Link } from 'react-router-dom';
import Brand from '../common/Brand';
import { clinicHours } from '../../constants/homeData';
import { CLINIC_INFO } from '../../config';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand"><Brand href="/" /><p>Chăm sóc thú y tận tâm để mỗi người bạn nhỏ luôn khỏe mạnh và hạnh phúc. 🐾</p></div>
        <div><h3>Dịch vụ</h3><a href="/#services">Khám lâm sàng</a><a href="/#services">Tiêm phòng</a><a href="/#services">Xét nghiệm</a><a href="/#services">Chẩn đoán hình ảnh</a></div>
        <div><h3>Khách hàng</h3><Link to="/portal/booking">Đặt lịch khám</Link><Link to="/portal/appointments">Lịch hẹn của tôi</Link><Link to="/portal/medical-history">Lịch sử khám bệnh</Link><a href="/#faq">Hỏi đáp</a></div>
        <div><h3>Liên hệ</h3><p>📍 {CLINIC_INFO.address}</p><p>📞 {CLINIC_INFO.hotline}</p><p>✉️ {CLINIC_INFO.email}</p><p>🕒 Sáng {clinicHours.morning} · Chiều {clinicHours.afternoon}</p><p>🚑 Cấp cứu: đưa bé đến ngay, không cần đặt lịch</p></div>
      </div>
      <div className="container footer-bottom"><span>© 2026 PawCare. Phòng khám thú y. 🐾</span><div><a href="/#about">Về chúng tôi</a><a href="/#process">Quy trình khám</a></div></div>
    </footer>
  );
}
