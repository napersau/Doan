// Xuất CSV mở được trực tiếp bằng Excel: UTF-8 có BOM (giữ tiếng Việt), dấu phẩy, mỗi dòng CRLF.
import { todayIso } from './format';

const BOM = '﻿';

/**
 * Một ô CSV. Chuỗi bắt đầu bằng = + - @ (hoặc tab / xuống dòng) bị Excel hiểu là công thức (CSV injection): thêm dấu ' phía trước.
 * Cột `text` (SĐT, mã số) xuất dạng ="0901..." để Excel không bỏ số 0 đầu.
 */
export function csvCell(value, { text = false } = {}) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  let cell = String(value);
  if (text && /^[0-9+]+$/.test(cell)) return `="${cell}"`;
  if (/^[=+\-@\t\r]/.test(cell)) cell = `'${cell}`;
  return /[",\r\n]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell;
}

/** columns: [{ title, value: (row) => giá trị, text?: true }] */
export function toCsv(columns, rows) {
  const header = columns.map((column) => csvCell(column.title)).join(',');
  const body = rows.map((row) => columns.map((column) => csvCell(column.value(row), column)).join(','));
  return [header, ...body].join('\r\n');
}

/** Tên tệp: <tiền tố>-yyyy-MM-dd.csv theo ngày phòng khám (hoặc hậu tố tự đặt, ví dụ khoảng ngày lọc). */
export const csvFileName = (prefix, suffix = todayIso()) => `${prefix}-${suffix}.csv`;

export function downloadCsv(fileName, columns, rows) {
  const blob = new Blob([BOM, toCsv(columns, rows)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Lấy MỌI trang của một API phân trang (PageResponse) theo bộ lọc hiện tại, tối đa `limit` dòng.
 * fetchPage(page, size) trả { items, last }. Trả { rows, truncated }.
 */
export async function fetchAllPages(fetchPage, { size = 100, limit = 5000 } = {}) {
  const rows = [];
  for (let page = 0; rows.length < limit; page += 1) {
    const data = await fetchPage(page, size);
    rows.push(...(data.items || []));
    if (data.last || !data.items?.length) return { rows: rows.slice(0, limit), truncated: false };
  }
  return { rows: rows.slice(0, limit), truncated: true };
}
