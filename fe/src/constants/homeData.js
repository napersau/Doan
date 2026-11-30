// Nội dung tĩnh của trang chủ công khai. Chỉ mô tả những gì hệ thống thực sự làm (quy trình, quy tắc đặt lịch, danh mục dịch vụ);
// không ghi giá tiền (giá lấy từ bảng giá hiện hành lúc chỉ định) và không đưa số liệu thống kê không có nguồn.

/** Giờ nhận khám: khớp 14 khung giờ cấu hình ở appointment-service (sáng 08:00–11:00, chiều 13:30–16:30, mỗi khung 30 phút). */
export const clinicHours = { morning: '08:00 – 11:30', afternoon: '13:30 – 17:00' };

export const heroFacts = [
  { value: 'Sáng & chiều', label: `${clinicHours.morning} · ${clinicHours.afternoon}` },
  { value: 'Hồ sơ điện tử', label: 'Kết quả và đơn thuốc lưu lại cho từng bé' },
  { value: 'Thông báo', label: 'Qua ứng dụng và email' },
];

export const aboutPoints = [
  { icon: '🩺', title: 'Một bác sĩ phụ trách trọn ca', description: 'Bác sĩ thú y khám, chỉ định, kết luận và kê đơn cho bé từ đầu đến cuối một lần khám.' },
  { icon: '🧪', title: 'Xét nghiệm & chẩn đoán hình ảnh tại chỗ', description: 'Phòng xét nghiệm và phòng X-quang, siêu âm ngay trong phòng khám; kết quả chuyển thẳng cho bác sĩ.' },
  { icon: '🎫', title: 'Gọi khám theo số thứ tự', description: 'Mỗi lượt khám có số thứ tự rõ ràng; ca cấp cứu luôn được ưu tiên khám trước.' },
  { icon: '📋', title: 'Minh bạch từng khoản', description: 'Mỗi dịch vụ có hóa đơn riêng, được thu ngân xác nhận trước khi thanh toán.' },
];

export const aboutPhotos = [
  { image: '/images/landing/pet-bella.jpg', alt: 'Chú chó vui vẻ sau buổi khám' },
  { image: '/images/landing/pet-luna.jpg', alt: 'Thú cưng được chăm sóc tại phòng khám' },
  { image: '/images/landing/pet-cooper.jpg', alt: 'Thú cưng khỏe mạnh' },
];

/** Dịch vụ điển hình theo nhóm dịch vụ trong danh mục của phòng khám (service_categories). */
export const services = [
  { icon: '🩺', tone: 'orange', title: 'Khám lâm sàng', description: 'Khám tổng quát, đo sinh hiệu, chẩn đoán và tư vấn chăm sóc, dinh dưỡng cho bé.', note: 'Đặt lịch trực tuyến' },
  { icon: '💉', tone: 'pink', title: 'Tiêm phòng', description: 'Tiêm vaccine phòng bệnh cho chó, mèo theo lịch phù hợp với độ tuổi và sức khỏe của bé.', note: 'Bác sĩ khám trước khi tiêm' },
  { icon: '🪱', tone: 'yellow', title: 'Tẩy giun & ký sinh trùng', description: 'Tẩy giun định kỳ, điều trị ve, rận, nấm và các bệnh ký sinh trùng ngoài da.', note: 'Thực hiện ngay tại phòng khám' },
  { icon: '🧪', tone: 'purple', title: 'Xét nghiệm', description: 'Công thức máu, sinh hóa và các chỉ số khác; kết quả được đối chiếu khoảng tham chiếu theo loài.', note: 'Theo chỉ định của bác sĩ' },
  { icon: '🩻', tone: 'blue', title: 'Chẩn đoán hình ảnh', description: 'Chụp X-quang và siêu âm giúp bác sĩ đánh giá chính xác tình trạng bên trong cơ thể.', note: 'Theo chỉ định của bác sĩ' },
  { icon: '⚕️', tone: 'green', title: 'Thủ thuật & điều trị', description: 'Tiêm, truyền dịch, xử lý vết thương và các thủ thuật cần thiết trong quá trình điều trị.', note: 'Theo chỉ định của bác sĩ' },
];

/** Quy trình một lần khám, đúng thứ tự nghiệp vụ của hệ thống (thu trước phí khám, phiếu xếp hàng, cận lâm sàng, chốt ca, thanh toán). */
export const processSteps = [
  { title: 'Đặt lịch trực tuyến', description: 'Chọn thú cưng, ngày và khung giờ còn trống. Lễ tân xác nhận và bạn nhận thông báo.' },
  { title: 'Tiếp đón & phí khám', description: 'Đến phòng khám, Lễ tân tiếp nhận bé và bạn nộp phí khám tại quầy thu ngân.' },
  { title: 'Nhận số thứ tự', description: 'Số thứ tự hiện ngay trên ứng dụng. Bác sĩ gọi theo thứ tự, ca cấp cứu được ưu tiên.' },
  { title: 'Khám & cận lâm sàng', description: 'Bác sĩ khám cho bé. Nếu cần xét nghiệm hoặc chụp chiếu, bạn nộp phí rồi nhận số tại phòng tương ứng.' },
  { title: 'Kết luận & đơn thuốc', description: 'Bác sĩ đọc kết quả, chẩn đoán và kê đơn. Thu ngân thanh toán các khoản còn lại và bán thuốc theo đơn.' },
  { title: 'Theo dõi sau khám', description: 'Chẩn đoán, kết quả và đơn thuốc lưu trong hồ sơ của bé để xem lại bất cứ lúc nào.' },
];

/** Câu hỏi thường gặp: trả lời theo đúng quy tắc của hệ thống đặt lịch và khám bệnh. */
export const faqs = [
  { question: 'Tôi có cần chọn bác sĩ khi đặt lịch không?', answer: 'Không cần. Khi bé đến, Lễ tân phân công bác sĩ đang làm việc để thời gian chờ ngắn nhất. Bác sĩ đã nhận ca sẽ phụ trách bé đến khi kết thúc lần khám.' },
  { question: 'Đặt lịch trực tuyến thì bao giờ được xác nhận?', answer: 'Yêu cầu đặt lịch ở trạng thái chờ xác nhận. Khi Lễ tân duyệt, bạn nhận thông báo trên ứng dụng và qua email (nếu tài khoản có email).' },
  { question: 'Tôi muốn hủy hoặc đổi lịch hẹn?', answer: 'Bạn tự hủy hoặc đổi trong mục "Lịch hẹn của tôi", trước giờ hẹn ít nhất 2 giờ. Sát giờ hơn, vui lòng liên hệ phòng khám.' },
  { question: 'Nếu tôi đến trễ hoặc không đến được thì sao?', answer: 'Quá 30 phút kể từ giờ bắt đầu khung hẹn mà bé chưa được tiếp đón, lịch hẹn được ghi nhận là vắng mặt. Bạn có thể đặt một lịch mới.' },
  { question: 'Bé cần cấp cứu thì phải làm gì?', answer: 'Hãy đưa bé đến phòng khám ngay, không cần đặt lịch. Ca cấp cứu được khám trước mọi ca khác, thanh toán sau.' },
  { question: 'Xem lại kết quả khám và đơn thuốc ở đâu?', answer: 'Trong mục "Lịch sử khám bệnh": có chẩn đoán, kết quả xét nghiệm, hình ảnh chẩn đoán và đơn thuốc của từng lần khám.' },
];

export const bookingBenefits = [
  { icon: '🗓️', title: 'Thấy ngay chỗ trống', description: 'Số chỗ còn lại của từng khung giờ cập nhật theo thời gian thực' },
  { icon: '🔔', title: 'Nhận thông báo', description: 'Xác nhận lịch hẹn, số thứ tự và kết quả khám' },
  { icon: '📋', title: 'Hồ sơ ở một nơi', description: 'Thú cưng, lịch hẹn, lịch sử khám và đơn thuốc' },
];

export const bookingSteps = [
  'Đăng nhập hoặc tạo tài khoản khách hàng.',
  'Chọn thú cưng của bạn (hoặc thêm bé mới).',
  'Mô tả lý do khám hoặc triệu chứng của bé.',
  'Chọn ngày, khung giờ còn trống rồi gửi yêu cầu.',
];
