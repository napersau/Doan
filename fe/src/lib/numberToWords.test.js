import { moneyToWords } from './numberToWords';

describe('moneyToWords', () => {
  test.each([
    [0, 'Không đồng'],
    [5, 'Năm đồng'],
    [10, 'Mười đồng'],
    [15, 'Mười lăm đồng'],
    [21, 'Hai mươi mốt đồng'],
    [25, 'Hai mươi lăm đồng'],
    [105, 'Một trăm lẻ năm đồng'],
    [110, 'Một trăm mười đồng'],
    [1005, 'Một nghìn không trăm lẻ năm đồng'],
    [10000, 'Mười nghìn đồng'],
    [125000, 'Một trăm hai mươi lăm nghìn đồng'],
    [1250500, 'Một triệu hai trăm năm mươi nghìn năm trăm đồng'],
    [2001000, 'Hai triệu không trăm lẻ một nghìn đồng'],
    [1000000000, 'Một tỷ đồng'],
    [1000000005, 'Một tỷ không trăm lẻ năm đồng'],
  ])('%d -> %s', (amount, words) => {
    expect(moneyToWords(amount)).toBe(words);
  });

  test('rounds decimals and accepts strings from BigDecimal JSON', () => {
    expect(moneyToWords('150000.40')).toBe('Một trăm năm mươi nghìn đồng');
    expect(moneyToWords(null)).toBe('Không đồng');
  });
});
