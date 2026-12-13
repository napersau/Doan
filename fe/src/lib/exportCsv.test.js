import { csvCell, csvFileName, fetchAllPages, toCsv } from './exportCsv';

describe('csvCell', () => {
  test('quotes commas, quotes and line breaks', () => {
    expect(csvCell('Lu, Milo')).toBe('"Lu, Milo"');
    expect(csvCell('Bé "Lu"')).toBe('"Bé ""Lu"""');
    expect(csvCell('dòng 1\ndòng 2')).toBe('"dòng 1\ndòng 2"');
  });

  test('neutralises spreadsheet formulas in text (CSV injection)', () => {
    expect(csvCell('=HYPERLINK("http://x")')).toBe('"\'=HYPERLINK(""http://x"")"');
    expect(csvCell('+84')).toBe("'+84");
    expect(csvCell('-5')).toBe("'-5");
    expect(csvCell('@SUM(A1)')).toBe("'@SUM(A1)");
  });

  test('keeps numbers as numbers and phone numbers as text', () => {
    expect(csvCell(-5000)).toBe('-5000');
    expect(csvCell('0901234567', { text: true })).toBe('="0901234567"');
    expect(csvCell(null)).toBe('');
  });
});

test('toCsv writes a header and CRLF rows in column order', () => {
  const csv = toCsv([{ title: 'Mã ca', value: (row) => row.code }, { title: 'SĐT', value: (row) => row.phone, text: true }],
    [{ code: 'VIS-1', phone: '0901234567' }, { code: 'VIS-2', phone: null }]);
  expect(csv).toBe('Mã ca,SĐT\r\nVIS-1,="0901234567"\r\nVIS-2,');
});

test('csvFileName appends the given suffix', () => {
  expect(csvFileName('ca-da-xu-ly', '2026-12-01_2026-12-07')).toBe('ca-da-xu-ly-2026-12-01_2026-12-07.csv');
});

describe('fetchAllPages', () => {
  test('reads pages until the last one', async () => {
    const pages = [{ items: [1, 2], last: false }, { items: [3], last: true }];
    const fetchPage = jest.fn((page) => Promise.resolve(pages[page]));
    await expect(fetchAllPages(fetchPage, { size: 2 })).resolves.toEqual({ rows: [1, 2, 3], truncated: false });
    expect(fetchPage).toHaveBeenCalledTimes(2);
  });

  test('stops at the row limit and reports truncation', async () => {
    const fetchPage = jest.fn(() => Promise.resolve({ items: [1, 2, 3], last: false }));
    await expect(fetchAllPages(fetchPage, { size: 3, limit: 5 })).resolves.toEqual({ rows: [1, 2, 3, 1, 2], truncated: true });
  });
});
