import { useState } from 'react';
import StaffLayout from '../../layouts/StaffLayout';
import Modal from '../../components/common/Modal';
import { ROOM } from './QueuePage';
import { RANGES } from '../../components/shared/ProcessedVisitsView';
import { ImagingResults, LabResultsTable } from '../../components/shared/MedicalEntry';
import { AsyncView, Button, Field, Input, Notice, PageHead, Pager, Panel, SearchBox, Table } from '../../components/ui';
import { paraclinicApi, visitsApi } from '../../api/endpoints';
import useAsync from '../../hooks/useAsync';
import useDebounced from '../../hooks/useDebounced';
import { csvFileName, downloadCsv, fetchAllPages } from '../../lib/exportCsv';
import { formatDateTime, formatNumber, todayIso } from '../../lib/format';
import { sameId } from '../../lib/ids';

const PAGE_SIZE = 20;
const EXPORT_LIMIT = 5000;

const CSV_COLUMNS = [
  { title: 'Mã ca', value: (row) => row.visitCode },
  { title: 'Hoàn tất lúc', value: (row) => formatDateTime(row.completedAt) },
  { title: 'Thú cưng', value: (row) => row.petName },
  { title: 'Mã thú cưng', value: (row) => row.petCode },
  { title: 'Loài', value: (row) => row.speciesName },
  { title: 'Dịch vụ', value: (row) => row.serviceName },
  { title: 'Cấp cứu', value: (row) => (row.emergency ? 'Có' : 'Không') },
];

/** Kết quả đã nhập của một dịch vụ: lấy từ chi tiết đợt khám rồi lọc đúng chỉ định đang xem. */
function ResultDialog({ kind, item, onClose }) {
  const visit = useAsync(() => visitsApi.get(item.visitId), [item.visitId]);
  const own = (results) => (results || []).filter((result) => sameId(result.serviceDetailId, item.serviceDetailId));
  return <Modal title={`${item.petName} — ${item.serviceName}`} id="result-title" onClose={onClose} className="ui-dialog-wide">
    <div className="ui-form-body">
      <AsyncView state={visit}>
        {(data) => {
          const results = own(kind === 'lab' ? data.labResults : data.imagingResults);
          if (!results.length) return <p className="ui-muted">Không có kết quả để hiển thị.</p>;
          return kind === 'lab' ? <LabResultsTable results={results} /> : <ImagingResults results={results} onDemand />;
        }}
      </AsyncView>
    </div>
  </Modal>;
}

/** "Ca đã thực hiện" của kỹ thuật viên Lab / CĐHA: chỉ các dịch vụ do chính mình hoàn tất, lọc theo ngày hoàn tất. */
export default function HistoryPage({ kind }) {
  const room = ROOM[kind];
  const [from, setFrom] = useState(todayIso());
  const [to, setTo] = useState(todayIso());
  const [keyword, setKeyword] = useState('');
  const [page, setPage] = useState(0);
  const [viewing, setViewing] = useState(null);
  const [exporting, setExporting] = useState(false);
  const [notice, setNotice] = useState(null);
  const search = useDebounced(keyword).trim();

  const invalid = !from || !to || from > to ? 'Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.' : '';
  const query = { queueType: room.queueType, fromDate: from, toDate: to, keyword: search || undefined };
  const list = useAsync(() => paraclinicApi.completed({ ...query, page, size: PAGE_SIZE }),
    [kind, from, to, search, page], { skip: Boolean(invalid) });

  const resetPage = (setter) => (value) => { setter(value); setPage(0); };
  const applyRange = (range) => { setFrom(range.from()); setTo(range.to()); setPage(0); };
  const activeRange = RANGES.find((range) => range.from() === from && range.to() === to)?.key;

  const exportCsv = async () => {
    setExporting(true); setNotice(null);
    try {
      const { rows, truncated } = await fetchAllPages((p, size) => paraclinicApi.completed({ ...query, page: p, size }), { limit: EXPORT_LIMIT });
      if (!rows.length) { setNotice({ type: 'info', text: 'Không có ca nào khớp bộ lọc để xuất.' }); return; }
      downloadCsv(csvFileName(kind === 'lab' ? 'xet-nghiem-da-thuc-hien' : 'cdha-da-thuc-hien', from === to ? from : `${from}_${to}`), CSV_COLUMNS, rows);
      setNotice({ type: truncated ? 'warning' : 'success', text: truncated
        ? `Đã xuất ${formatNumber(rows.length)} dòng đầu tiên (giới hạn ${formatNumber(EXPORT_LIMIT)}). Thu hẹp khoảng ngày để xuất đủ.`
        : `Đã xuất ${formatNumber(rows.length)} dòng ra tệp CSV (mở bằng Excel).` });
    } catch (problem) {
      setNotice({ type: 'error', text: problem.message || 'Không xuất được dữ liệu.' });
    } finally { setExporting(false); }
  };

  const columns = [
    { title: 'Mã ca', render: (row) => <><strong>{row.visitCode}</strong><small>Hoàn tất {formatDateTime(row.completedAt)}</small></> },
    { title: 'Thú cưng', render: (row) => <><strong>{row.petName}</strong>{row.emergency && <span className="ui-emergency"> · CẤP CỨU</span>}<small>{row.speciesName} · {row.petCode}</small></> },
    { title: 'Dịch vụ', render: (row) => row.serviceName },
    { title: '', align: 'right', render: (row) => <Button className="small" onClick={() => setViewing(row)}>Xem kết quả</Button> },
  ];

  return <StaffLayout area={room.area} title="Ca đã thực hiện">
    <PageHead eyebrow={room.eyebrow} title="Ca đã thực hiện">Các dịch vụ bạn đã nhập kết quả và hoàn tất, theo ngày hoàn tất.</PageHead>
    <Notice notice={notice} onClose={() => setNotice(null)} />
    <Panel>
      <div className="ui-toolbar" style={{ margin: 0, alignItems: 'flex-end', flexWrap: 'wrap' }}>
        <Field label="Từ ngày"><Input type="date" value={from} max={to} onChange={(event) => resetPage(setFrom)(event.target.value)} /></Field>
        <Field label="Đến ngày"><Input type="date" value={to} min={from} max={todayIso()} onChange={(event) => resetPage(setTo)(event.target.value)} /></Field>
        <div className="ui-actions">{RANGES.map((range) => <Button key={range.key} className="small" variant={activeRange === range.key ? 'primary' : 'secondary'} onClick={() => applyRange(range)}>{range.label}</Button>)}</div>
      </div>
      <div className="ui-toolbar" style={{ margin: '12px 0 0', flexWrap: 'wrap' }}>
        <SearchBox value={keyword} onChange={resetPage(setKeyword)} placeholder="Mã ca, tên / mã thú cưng, tên dịch vụ" label="Tìm ca đã thực hiện" />
        <Button onClick={list.refresh}>Làm mới</Button>
        <Button variant="primary" busy={exporting} disabled={Boolean(invalid)} onClick={exportCsv}>Xuất Excel (CSV)</Button>
      </div>
      {invalid && <div className="ui-alert error" role="alert" style={{ marginTop: 12 }}><span>{invalid}</span></div>}
    </Panel>
    {!invalid && <Panel flush>
      <AsyncView state={list} isEmpty={(data) => data.items.length === 0} empty="Bạn chưa hoàn tất dịch vụ nào trong khoảng ngày này.">
        {(data) => <><Table caption="Dịch vụ đã thực hiện" rows={data.items} rowKey="serviceDetailId" rowClass={(row) => (row.emergency ? 'emergency' : '')} columns={columns} /><Pager page={data} onChange={setPage} /></>}
      </AsyncView>
    </Panel>}
    {viewing && <ResultDialog kind={kind} item={viewing} onClose={() => setViewing(null)} />}
  </StaffLayout>;
}
