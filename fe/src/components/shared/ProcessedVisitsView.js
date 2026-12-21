import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AsyncView, Badge, Button, Field, Input, Notice, Pager, Panel, SearchBox, Select, Stats, Table } from '../ui';
import { visitsApi } from '../../api/endpoints';
import { useAuth } from '../../contexts/AuthContext';
import useAsync from '../../hooks/useAsync';
import useDebounced from '../../hooks/useDebounced';
import { csvFileName, downloadCsv, fetchAllPages } from '../../lib/exportCsv';
import { formatDateTime, formatNumber, todayIso } from '../../lib/format';
import { labelOf, VISIT_STATUS } from '../../lib/labels';

const MAX_DAYS = 366;
const PAGE_SIZE = 20;
const EXPORT_LIMIT = 5000;
// Ca chưa kết thúc: đang chờ / khám / chờ kết quả / chờ thanh toán
const OPEN_STATUSES = ['WAITING', 'IN_PROGRESS', 'WAITING_RESULTS', 'RESULTS_READY', 'WAITING_PAYMENT'];

function firstDayOfMonth() {
  return `${todayIso().slice(0, 8)}01`;
}

export const RANGES = [
  { key: 'today', label: 'Hôm nay', from: () => todayIso(), to: () => todayIso() },
  { key: '7d', label: '7 ngày', from: () => todayIso(-6), to: () => todayIso() },
  { key: '30d', label: '30 ngày', from: () => todayIso(-29), to: () => todayIso() },
  { key: 'month', label: 'Tháng này', from: firstDayOfMonth, to: () => todayIso() },
];

const CSV_COLUMNS = [
  { title: 'Mã ca', value: (v) => v.visitCode },
  { title: 'Tiếp nhận lúc', value: (v) => formatDateTime(v.checkedInAt) },
  { title: 'Thú cưng', value: (v) => v.petName },
  { title: 'Mã thú cưng', value: (v) => v.petCode },
  { title: 'Loài', value: (v) => v.speciesName },
  { title: 'Chủ nuôi', value: (v) => v.ownerName },
  { title: 'SĐT chủ nuôi', value: (v) => v.ownerPhone, text: true },
  { title: 'Bác sĩ', value: (v) => v.doctorName || 'Chưa phân công' },
  { title: 'Cấp cứu', value: (v) => (v.emergency ? 'Có' : 'Không') },
  { title: 'Trạng thái', value: (v) => labelOf(VISIT_STATUS, v.status) },
  { title: 'Lý do đến khám', value: (v) => v.reasonForVisit },
  { title: 'Bắt đầu khám', value: (v) => (v.startedAt ? formatDateTime(v.startedAt) : '') },
  { title: 'Chốt ca', value: (v) => (v.closedAt ? formatDateTime(v.closedAt) : '') },
  { title: 'Hoàn tất', value: (v) => (v.completedAt ? formatDateTime(v.completedAt) : '') },
  { title: 'Lý do hủy', value: (v) => v.cancelReason },
];

const daysBetween = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / 86400000) + 1;

/**
 * "Ca đã xử lý" (góp ý sau demo): thống kê + bộ lọc + danh sách đợt khám + xuất CSV, dùng chung cho Lễ tân và Bác sĩ.
 * Chỉ ĐỌC qua GET /clinical/pet-visits (fromDate/toDate, doctorId, receptionistId, status, keyword); số liệu thẻ thống kê là
 * totalElements của các lời gọi size=1 nên khớp đúng bộ lọc. mode = 'vet': cố định doctorId = Bác sĩ đang đăng nhập.
 */
export default function ProcessedVisitsView({ mode, detailLink, detailLabel }) {
  const { user } = useAuth();
  const isVet = mode === 'vet';
  const [from, setFrom] = useState(todayIso());
  const [to, setTo] = useState(todayIso());
  const [status, setStatus] = useState('');
  const [doctorId, setDoctorId] = useState('');
  const [mine, setMine] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [page, setPage] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [notice, setNotice] = useState(null);
  const search = useDebounced(keyword).trim();

  const invalid = !from || !to || from > to ? 'Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.'
    : daysBetween(from, to) > MAX_DAYS ? `Khoảng xem tối đa ${MAX_DAYS} ngày.` : '';
  // Bộ lọc chung cho thống kê, danh sách và xuất CSV (không có trạng thái: thống kê đếm theo từng trạng thái)
  const base = {
    fromDate: from, toDate: to, keyword: search || undefined,
    doctorId: isVet ? user.id : (doctorId || undefined),
    receptionistId: !isVet && mine ? user.id : undefined,
  };
  const deps = [from, to, search, base.doctorId, base.receptionistId];

  const doctors = useAsync(() => (isVet ? Promise.resolve([]) : visitsApi.doctorsStatus()), []);
  const stats = useAsync(async () => {
    const count = (extra) => visitsApi.list({ ...base, ...extra, page: 0, size: 1 }).then((data) => data.totalElements);
    const [total, completed, cancelled, ...open] = await Promise.all([count({}), count({ status: 'COMPLETED' }), count({ status: 'CANCELLED' }),
      ...OPEN_STATUSES.map((s) => count({ status: s }))]);
    return { total, completed, cancelled, open: open.reduce((sum, n) => sum + n, 0) };
  }, deps, { skip: Boolean(invalid) });
  const list = useAsync(() => visitsApi.list({ ...base, status: status || undefined, page, size: PAGE_SIZE }),
    [...deps, status, page], { skip: Boolean(invalid) });

  const resetPage = (setter) => (value) => { setter(value); setPage(0); };
  const applyRange = (range) => { setFrom(range.from()); setTo(range.to()); setPage(0); };
  const refresh = () => { stats.refresh(); list.refresh(); };

  const exportCsv = async () => {
    setExporting(true); setNotice(null);
    try {
      const { rows, truncated } = await fetchAllPages((p, size) => visitsApi.list({ ...base, status: status || undefined, page: p, size }), { limit: EXPORT_LIMIT });
      if (!rows.length) { setNotice({ type: 'info', text: 'Không có ca nào khớp bộ lọc để xuất.' }); return; }
      downloadCsv(csvFileName(isVet ? 'ca-da-kham' : 'ca-da-xu-ly', from === to ? from : `${from}_${to}`), CSV_COLUMNS, rows);
      setNotice({ type: truncated ? 'warning' : 'success', text: truncated
        ? `Đã xuất ${formatNumber(rows.length)} ca đầu tiên (giới hạn ${formatNumber(EXPORT_LIMIT)}). Thu hẹp khoảng ngày để xuất đủ.`
        : `Đã xuất ${formatNumber(rows.length)} ca ra tệp CSV (mở bằng Excel).` });
    } catch (problem) {
      setNotice({ type: 'error', text: problem.message || 'Không xuất được dữ liệu.' });
    } finally { setExporting(false); }
  };

  const activeRange = RANGES.find((range) => range.from() === from && range.to() === to)?.key;
  const columns = [
    { title: 'Mã ca', render: (v) => <><strong>{v.visitCode}</strong><small>{formatDateTime(v.checkedInAt)}</small></> },
    { title: 'Thú cưng', render: (v) => <>{v.petName}{v.emergency && <span className="ui-emergency"> · CẤP CỨU</span>}<small>{v.speciesName} · {v.petCode}</small></> },
    { title: 'Chủ nuôi', render: (v) => <>{v.ownerName || '—'}<small>{v.ownerPhone}</small></> },
    ...(isVet ? [] : [{ title: 'Bác sĩ', render: (v) => v.doctorName || <span className="ui-muted">Chưa phân công</span> }]),
    { title: 'Trạng thái', render: (v) => <><Badge map={VISIT_STATUS} value={v.status} />{v.completedAt && <small>Hoàn tất {formatDateTime(v.completedAt)}</small>}</> },
    { title: '', align: 'right', render: (v) => <Link className="ui-button small" to={detailLink(v)}>{detailLabel}</Link> },
  ];

  return <>
    <Notice notice={notice} onClose={() => setNotice(null)} />
    <Panel>
      <div className="ui-toolbar" style={{ margin: 0, alignItems: 'flex-end', flexWrap: 'wrap' }}>
        <Field label="Từ ngày"><Input type="date" value={from} max={to} onChange={(event) => resetPage(setFrom)(event.target.value)} /></Field>
        <Field label="Đến ngày"><Input type="date" value={to} min={from} max={todayIso()} onChange={(event) => resetPage(setTo)(event.target.value)} /></Field>
        <div className="ui-actions">{RANGES.map((range) => <Button key={range.key} className="small" variant={activeRange === range.key ? 'primary' : 'secondary'} onClick={() => applyRange(range)}>{range.label}</Button>)}</div>
      </div>
      <div className="ui-toolbar" style={{ margin: '12px 0 0', flexWrap: 'wrap' }}>
        <SearchBox value={keyword} onChange={resetPage(setKeyword)} placeholder="Mã ca, tên / mã thú cưng, SĐT chủ nuôi" label="Tìm ca khám" />
        <Select aria-label="Trạng thái" value={status} onChange={(event) => resetPage(setStatus)(event.target.value)}>
          <option value="">Mọi trạng thái</option>{Object.entries(VISIT_STATUS).map(([key, value]) => <option key={key} value={key}>{value.label}</option>)}</Select>
        {!isVet && <Select aria-label="Bác sĩ" value={doctorId} onChange={(event) => resetPage(setDoctorId)(event.target.value)}>
          <option value="">Mọi bác sĩ</option>{(doctors.data || []).map((d) => <option key={d.doctorId} value={d.doctorId}>{d.fullName}</option>)}</Select>}
        {!isVet && <label className="ui-check"><input type="checkbox" checked={mine} onChange={(event) => resetPage(setMine)(event.target.checked)} />Chỉ ca tôi tiếp nhận</label>}
        <Button onClick={refresh}>Làm mới</Button>
        <Button variant="primary" busy={exporting} disabled={Boolean(invalid)} onClick={exportCsv}>Xuất Excel (CSV)</Button>
      </div>
      {invalid && <div className="ui-alert error" role="alert" style={{ marginTop: 12 }}><span>{invalid}</span></div>}
    </Panel>
    {!invalid && <AsyncView state={stats}>{(s) => <Stats items={[
      [isVet ? 'Ca của tôi' : 'Tổng số ca', formatNumber(s.total), from === to ? 'Theo ngày tiếp nhận' : `${daysBetween(from, to)} ngày`],
      ['Hoàn tất', formatNumber(s.completed), s.total ? `${formatNumber((s.completed / s.total) * 100, 1)}% tổng số ca` : undefined, 'green'],
      ['Đang xử lý', formatNumber(s.open), 'Chờ khám, đang khám, chờ kết quả, chờ thanh toán', s.open ? 'amber' : ''],
      ['Đã hủy', formatNumber(s.cancelled)]]} />}</AsyncView>}
    {!invalid && <Panel flush>
      <AsyncView state={list} isEmpty={(data) => data.items.length === 0} empty="Không có ca nào khớp bộ lọc.">
        {(data) => <><Table caption="Danh sách ca khám" rows={data.items} rowClass={(v) => (v.emergency ? 'emergency' : '')} columns={columns} /><Pager page={data} onChange={setPage} /></>}
      </AsyncView>
    </Panel>}
  </>;
}
