// Đọc số tiền (VND) thành chữ tiếng Việt cho dòng "Bằng chữ" trên hóa đơn: 1.005 -> "Một nghìn không trăm lẻ năm đồng".
const DIGITS = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];

/** Đọc một nhóm ba chữ số. full = true khi nhóm đứng sau một nhóm lớn hơn (phải đọc cả "không trăm", "lẻ"). */
function readTriple(value, full) {
  const hundreds = Math.floor(value / 100);
  const tens = Math.floor((value % 100) / 10);
  const units = value % 10;
  const words = [];
  if (full || hundreds > 0) words.push(DIGITS[hundreds], 'trăm');
  if (tens > 1) words.push(DIGITS[tens], 'mươi');
  else if (tens === 1) words.push('mười');
  else if (units > 0 && words.length) words.push('lẻ');
  if (units === 1 && tens > 1) words.push('mốt');
  else if (units === 5 && tens > 0) words.push('lăm');
  else if (units > 0) words.push(DIGITS[units]);
  return words.join(' ');
}

/** Số nguyên không âm nhỏ hơn 1 tỷ: các nhóm triệu / nghìn / đơn vị; nhóm bằng 0 bỏ qua. */
function readBelowBillion(value, full) {
  const groups = [[Math.floor(value / 1e6), 'triệu'], [Math.floor((value % 1e6) / 1e3), 'nghìn'], [value % 1e3, '']];
  const words = [];
  groups.forEach(([group, unit]) => {
    if (group === 0) return;
    words.push(readTriple(group, full || words.length > 0), unit);
  });
  return words.filter(Boolean).join(' ');
}

function readInteger(value, full = false) {
  if (value < 1e9) return readBelowBillion(value, full);
  const billions = Math.floor(value / 1e9);
  const rest = value % 1e9;
  const head = `${readInteger(billions, full)} tỷ`;
  return rest ? `${head} ${readBelowBillion(rest, true)}` : head;
}

/** Số tiền bằng chữ, viết hoa chữ đầu, kết thúc bằng "đồng". Làm tròn tới đồng; âm thì thêm "Âm". */
export function moneyToWords(amount) {
  const number = Math.round(Number(amount) || 0);
  const text = number === 0 ? 'không' : `${number < 0 ? 'âm ' : ''}${readInteger(Math.abs(number))}`;
  return `${text.charAt(0).toUpperCase()}${text.slice(1)} đồng`;
}
