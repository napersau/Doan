// Cấu hình kết nối tới backend. Chỉ cần đặt REACT_APP_API_URL (xem fe/.env.example).
// API Gateway là cổng duy nhất của backend; WebSocket thông báo cũng đi qua Gateway tại /ws.
// "same-origin": gọi API trên chính địa chỉ đang mở trang (nginx chuyển tiếp sang Gateway), dùng khi deploy qua Cloudflare Tunnel.
const configuredApiUrl = process.env.REACT_APP_API_URL || 'http://localhost:8080';
export const API_URL = (configuredApiUrl === 'same-origin' ? window.location.origin : configuredApiUrl).replace(/\/+$/, '');
export const WS_URL = `${API_URL.replace(/^http/i, 'ws')}/ws`;

export const SESSION_KEY = 'vetclinic_session';

// Thông tin phòng khám: in trên đầu chứng từ (đơn thuốc, hóa đơn thuốc) và hiện ở chân trang website (một nguồn duy nhất).
export const CLINIC_INFO = {
  name: 'Phòng khám Thú y PawCare',
  englishName: 'PawCare Veterinary Clinic',
  address: '123 Xuân Thủy, Cầu Giấy, Hà Nội',
  hotline: '1900 6868',
  email: 'hello@pawcare.vn',
};
