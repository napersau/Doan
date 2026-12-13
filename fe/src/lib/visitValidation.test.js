import { validateConclusion } from './visitValidation';

const TODAY = '2026-12-13';
const valid = { finalDiagnosis: 'Viêm da do nấm', followUpDate: '' };

describe('validateConclusion', () => {
  it('accepts a diagnosis without a follow-up date', () => {
    expect(validateConclusion(valid, TODAY)).toEqual({});
  });

  it('requires a non-blank final diagnosis', () => {
    expect(validateConclusion({ ...valid, finalDiagnosis: '   ' }, TODAY)).toHaveProperty('finalDiagnosis');
    expect(validateConclusion({ followUpDate: '' }, TODAY)).toHaveProperty('finalDiagnosis');
  });

  it('accepts a follow-up date today or later', () => {
    expect(validateConclusion({ ...valid, followUpDate: TODAY }, TODAY)).toEqual({});
    expect(validateConclusion({ ...valid, followUpDate: '2027-01-05' }, TODAY)).toEqual({});
  });

  it('rejects a follow-up date in the past', () => {
    expect(validateConclusion({ ...valid, followUpDate: '2026-12-12' }, TODAY).followUpDate).toBe('Ngày tái khám không được ở quá khứ.');
  });

  it('rejects a malformed follow-up date', () => {
    expect(validateConclusion({ ...valid, followUpDate: '13/12/2026' }, TODAY).followUpDate).toBe('Ngày tái khám không hợp lệ.');
  });
});
