import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Modal from '../common/Modal';
import { AsyncView, Button } from '../ui';
import { petsApi, visitsApi } from '../../api/endpoints';
import { useAuth } from '../../contexts/AuthContext';
import useAsync from '../../hooks/useAsync';
import { CLINIC_INFO } from '../../config';
import { CLINIC_ZONE, formatAge, formatDate, formatDateTime, formatMoney, formatNumber } from '../../lib/format';
import { sameId } from '../../lib/ids';
import { PAYMENT_STATUS, PET_GENDER, labelOf } from '../../lib/labels';
import { moneyToWords } from '../../lib/numberToWords';
import '../../styles/print.css';

/*
 * Mẫu in chứng từ (góp ý sau demo): ĐƠN THUỐC THÚ Y (bố cục theo mẫu đơn của Thông tư 12/2020/TT-BNNPTNT, Phụ lục VII) và HÓA ĐƠN BÁN LẺ THUỐC.
 * Chỉ dựng từ dữ liệu các API đã có, không ghi gì vào hệ thống. In bằng trình duyệt: tài liệu được gắn tạm vào <body> (.print-root),
 * CSS @media print chỉ in phần đó trên khổ A5.
 */

/** Ngày / tháng / năm của một Instant theo giờ phòng khám (dòng "Ngày ... tháng ... năm ..." trên chứng từ). */
function dateParts(instant) {
  const date = instant ? new Date(instant) : new Date();
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: CLINIC_ZONE, day: '2-digit', month: '2-digit', year: 'numeric' })
    .formatToParts(date).map((part) => [part.type, part.value]));
  return `Ngày ${parts.day} tháng ${parts.month} năm ${parts.year}`;
}

const show = (value) => (value === null || value === undefined || value === '' ? '…………' : value);

function ClinicHeader({ meta }) {
  return <header className="print-doc-head">
    <div className="clinic"><strong>{CLINIC_INFO.name}</strong><small>{CLINIC_INFO.address}</small><small>Điện thoại: {CLINIC_INFO.hotline} · {CLINIC_INFO.email}</small></div>
    <div className="meta">{meta.filter(Boolean).map((line) => <p key={line}>{line}</p>)}</div>
  </header>;
}

/** Cân nặng của lần đo gần nhất trong đợt khám; chưa đo thì lấy cân nặng gần nhất của hồ sơ thú cưng. */
function latestWeight(visit, pet) {
  const measured = [...(visit?.vitalSigns || [])].reverse().find((row) => row.weightKg != null)?.weightKg;
  const weight = measured ?? pet?.weight;
  return weight != null ? `${formatNumber(weight, 2)} kg` : null;
}

export function PrescriptionDocument({ prescription: p, visit, pet }) {
  const record = visit?.medicalRecord || {};
  const species = [visit?.speciesName || pet?.speciesName, pet?.breed].filter(Boolean).join(' · ');
  return <article className="print-doc" aria-label="Đơn thuốc thú y">
    <ClinicHeader meta={[`Mã đợt khám: ${p.visitCode}`, pet?.petCode ? `Mã thú cưng: ${pet.petCode}` : null]} />
    <h2 className="print-doc-title">ĐƠN THUỐC THÚ Y</h2>
    <p className="print-doc-subtitle">(Dùng cho điều trị động vật)</p>
    <div className="print-doc-info">
      <p><span>Chủ vật nuôi:</span> <strong>{show(p.ownerName || visit?.ownerName)}</strong></p>
      <p><span>Điện thoại:</span> {show(pet?.ownerPhone || visit?.ownerPhone)}</p>
      <p><span>Tên thú cưng:</span> <strong>{show(p.petName)}</strong></p>
      <p><span>Loài / giống:</span> {show(species)}</p>
      <p><span>Giới tính:</span> {show(PET_GENDER[pet?.gender])} · <span>Tuổi:</span> {pet?.dateOfBirth ? formatAge(pet.dateOfBirth) : '…………'}</p>
      <p><span>Cân nặng:</span> {show(latestWeight(visit, pet))}</p>
      {pet?.allergies && <p className="wide"><span>Tiền sử dị ứng:</span> <strong>{pet.allergies}</strong></p>}
      <p className="wide"><span>Chẩn đoán:</span> <strong>{show(record.finalDiagnosis || record.preliminaryDiagnosis)}</strong></p>
    </div>
    <table className="print-doc-table">
      <thead><tr><th>STT</th><th>Tên thuốc</th><th>ĐVT</th><th>SL</th><th>Liều dùng</th><th>Tần suất</th><th>Số ngày</th></tr></thead>
      <tbody>{(p.items || []).map((item, index) => <tr key={item.id ?? item.medicineId}>
        <td className="center">{index + 1}</td>
        <td><strong>{item.medicineName}</strong>{item.instructions && <small>Cách dùng: {item.instructions}</small>}</td>
        <td className="center">{item.unit}</td>
        <td className="num">{item.quantity}</td>
        <td>{item.dosage}</td>
        <td>{item.frequency}</td>
        <td className="center">{item.durationDays}</td>
      </tr>)}</tbody>
    </table>
    <p>Cộng khoản: <strong>{(p.items || []).length}</strong> loại thuốc.</p>
    <div className="print-doc-notes">
      {p.doctorNotes && <p><span>Lời dặn của bác sĩ:</span> {p.doctorNotes}</p>}
      {record.doctorAdvice && record.doctorAdvice !== p.doctorNotes && <p><span>Hướng dẫn chăm sóc:</span> {record.doctorAdvice}</p>}
      <p><span>Hẹn tái khám:</span> {record.followUpDate ? formatDate(record.followUpDate) : 'Theo chỉ định của bác sĩ'}</p>
    </div>
    <div className="print-doc-signs">
      <div className="sign"><strong>Chủ vật nuôi</strong><em>(Ký, ghi rõ họ tên)</em><div className="space" /></div>
      <div className="sign"><em>{dateParts(p.createdAt)}</em><strong>BÁC SĨ THÚ Y KÊ ĐƠN</strong><em>(Ký, ghi rõ họ tên)</em><div className="space" /><strong>{p.doctorName || ''}</strong><em>Số CCHN: ………………</em></div>
    </div>
    <p className="print-doc-foot">Dùng thuốc đúng liều, đúng thời gian ghi trong đơn. Mang theo đơn này khi tái khám. Có dấu hiệu bất thường, liên hệ phòng khám qua số {CLINIC_INFO.hotline}.</p>
  </article>;
}

export function MedicineInvoiceDocument({ invoice, visitCode, cashierName }) {
  const paid = invoice.paymentStatus === 'PAID';
  return <article className="print-doc" aria-label="Hóa đơn bán lẻ thuốc">
    <ClinicHeader meta={[`Số: ${invoice.invoiceCode}`, visitCode ? `Mã đợt khám: ${visitCode}` : null, `Lập: ${formatDateTime(invoice.createdAt)}`]} />
    <h2 className="print-doc-title">HÓA ĐƠN BÁN LẺ THUỐC THÚ Y{!paid && <span className="print-doc-stamp">{labelOf(PAYMENT_STATUS, invoice.paymentStatus).toUpperCase()}</span>}</h2>
    <p className="print-doc-subtitle">(Chứng từ nội bộ của phòng khám, không thay thế hóa đơn giá trị gia tăng)</p>
    <div className="print-doc-info">
      <p><span>Khách hàng:</span> <strong>{show(invoice.customerName)}</strong></p>
      <p><span>Điện thoại:</span> {show(invoice.customerPhone)}</p>
      <p><span>Thú cưng:</span> {show(invoice.petName)}</p>
      <p><span>Bác sĩ kê đơn:</span> {show(invoice.doctorName)}</p>
      <p className="wide"><span>Thanh toán:</span> {paid ? `Đã thu lúc ${formatDateTime(invoice.paidAt)}` : labelOf(PAYMENT_STATUS, invoice.paymentStatus)}</p>
    </div>
    <table className="print-doc-table">
      <thead><tr><th>STT</th><th>Tên thuốc</th><th>ĐVT</th><th>SL kê</th><th>SL mua</th><th>Đơn giá</th><th>VAT</th><th>Thành tiền</th></tr></thead>
      <tbody>{invoice.items.map((item, index) => <tr key={item.id ?? item.medicineId}>
        <td className="center">{index + 1}</td>
        <td>{item.medicineName}<small>{item.medicineCode}</small></td>
        <td className="center">{item.unit}</td>
        <td className="num">{item.prescribedQuantity}</td>
        <td className="num">{item.quantity}</td>
        <td className="num">{formatMoney(item.unitPrice)}</td>
        <td className="center">{Math.round(Number(item.vatRate) * 100)}%</td>
        <td className="num">{formatMoney(Number(item.amountBeforeVat) + Number(item.vatAmount))}</td>
      </tr>)}</tbody>
    </table>
    <dl className="print-doc-totals">
      <dt>Cộng tiền hàng (chưa VAT):</dt><dd>{formatMoney(invoice.amountBeforeVat)}</dd>
      <dt>Tiền thuế GTGT:</dt><dd>{formatMoney(invoice.vatAmount)}</dd>
      <dt>Giảm giá:</dt><dd>{Number(invoice.discountAmount) > 0 ? `− ${formatMoney(invoice.discountAmount)}` : formatMoney(0)}</dd>
      <dt className="grand">TỔNG THANH TOÁN:</dt><dd className="grand">{formatMoney(invoice.payableAmount)}</dd>
    </dl>
    <p className="print-doc-words">Số tiền viết bằng chữ: <strong>{moneyToWords(invoice.payableAmount)}</strong>.</p>
    <div className="print-doc-signs">
      <div className="sign"><em>&nbsp;</em><strong>KHÁCH HÀNG</strong><em>(Ký, ghi rõ họ tên)</em><div className="space" /></div>
      <div className="sign"><em>{dateParts(invoice.paidAt || invoice.createdAt)}</em><strong>NGƯỜI BÁN HÀNG</strong><em>(Ký, ghi rõ họ tên)</em><div className="space" /><strong>{cashierName || ''}</strong></div>
    </div>
    <p className="print-doc-foot">Quý khách vui lòng kiểm tra thuốc, số lượng và hạn dùng trước khi rời quầy. Thuốc đã bán không đổi trả. Cảm ơn quý khách đã tin tưởng {CLINIC_INFO.name}.</p>
  </article>;
}

/**
 * Hộp thoại xem trước + In. Bấm In: gắn bản in vào <body> (.print-root) rồi gọi window.print(); in xong (afterprint) thì gỡ ra.
 * state: kết quả useAsync (hoặc { data, loading, error }); renderDocument(data) dựng chứng từ.
 */
export function PrintDialog({ title, id, state, renderDocument, onClose }) {
  const [printing, setPrinting] = useState(false);
  useEffect(() => {
    if (!printing) return undefined;
    const done = () => setPrinting(false);
    window.addEventListener('afterprint', done);
    const timer = setTimeout(() => window.print(), 50);   // chờ React gắn .print-root vào DOM
    return () => { clearTimeout(timer); window.removeEventListener('afterprint', done); };
  }, [printing]);
  return <Modal title={title} id={id} onClose={onClose} className="ui-dialog-wide">
    <div className="ui-form-body">
      <AsyncView state={state}>{(data) => <>
        <div className="print-preview">{renderDocument(data)}</div>
        {printing && createPortal(<div className="print-root">{renderDocument(data)}</div>, document.body)}
      </>}</AsyncView>
    </div>
    <div className="ui-form-actions"><Button onClick={onClose}>Đóng</Button><Button variant="primary" disabled={!state.data || printing} onClick={() => setPrinting(true)}>In (khổ A5)</Button></div>
  </Modal>;
}

/** In đơn thuốc của một đợt khám: dùng cho Bác sĩ (màn hình khám) và Lễ tân (khách mua thuốc ngoài). */
export function PrescriptionPrintDialog({ visitId, onClose }) {
  const state = useAsync(async () => {
    const [prescription, visit] = await Promise.all([visitsApi.printPrescription(visitId), visitsApi.get(visitId)]);
    const pet = await petsApi.get(visit.petId).catch(() => null);   // chỉ để thêm giống / tuổi / dị ứng; thiếu vẫn in được
    return { prescription, visit, pet };
  }, [visitId]);
  return <PrintDialog title="In đơn thuốc" id="print-prescription-title" state={state} onClose={onClose}
    renderDocument={(data) => <PrescriptionDocument prescription={data.prescription} visit={data.visit} pet={data.pet} />} />;
}

/** In hóa đơn bán lẻ thuốc (đã thu). Tên người bán: thu ngân đang đăng nhập nếu chính họ thu hóa đơn này; không thì để trống ký tay. */
export function MedicineInvoicePrintDialog({ invoice, visitCode, onClose }) {
  const { user } = useAuth();
  const cashierName = sameId(invoice.cashierId, user?.id) ? user.fullName : '';
  const state = { data: invoice, loading: false, error: '' };
  return <PrintDialog title="In hóa đơn thuốc" id="print-medicine-invoice-title" state={state} onClose={onClose}
    renderDocument={(data) => <MedicineInvoiceDocument invoice={data} visitCode={visitCode} cashierName={cashierName} />} />;
}
