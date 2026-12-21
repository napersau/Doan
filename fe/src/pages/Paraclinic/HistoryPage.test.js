import { act, fireEvent, render, screen } from '@testing-library/react';
import HistoryPage from './HistoryPage';
import { paraclinicApi, visitsApi } from '../../api/endpoints';

jest.mock('../../api/endpoints', () => ({ paraclinicApi: { completed: jest.fn() }, visitsApi: { get: jest.fn(), list: jest.fn() } }));
jest.mock('../../layouts/StaffLayout', () => ({ __esModule: true, default: ({ children }) => <div>{children}</div> }));
jest.mock('../../contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 'k1' } }) }));

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = HTMLDialogElement.prototype.showModal || function open() { this.open = true; };
  HTMLDialogElement.prototype.close = HTMLDialogElement.prototype.close || function close() { this.open = false; };
});

test('KTV xét nghiệm xem ca đã thực hiện và chỉ thấy kết quả của đúng chỉ định đã chọn', async () => {
  paraclinicApi.completed.mockResolvedValue({ totalElements: 1, totalPages: 1, page: 0, last: true,
    items: [{ serviceDetailId: 'd1', visitId: 'v1', visitCode: 'VIS-1', petName: 'Lu', petCode: 'PET-1', speciesName: 'Chó', serviceName: 'Công thức máu', completedAt: '2026-12-22T02:00:00Z' }] });
  visitsApi.get.mockResolvedValue({ labResults: [
    { id: 1, serviceDetailId: 'd1', name: 'Hồng cầu', code: 'RBC', value: 6, unit: 'T/L', evaluation: 'NORMAL' },
    { id: 2, serviceDetailId: 'd2', name: 'Đường huyết', code: 'GLU', value: 5, unit: 'mmol/L', evaluation: 'NORMAL' }] });

  render(<HistoryPage kind="lab" />);
  expect(await screen.findByText('VIS-1')).toBeTruthy();
  expect(paraclinicApi.completed).toHaveBeenCalledWith(expect.objectContaining({ queueType: 'LABORATORY', page: 0 }));

  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Xem kết quả', hidden: true })); });
  expect(await screen.findByText('Hồng cầu')).toBeTruthy();
  expect(screen.queryByText('Đường huyết')).toBeNull();
});
