import { Schedule3, type CreditProvider } from '../Schedule3';

const createProvider = (foreignTaxCredit: number, educationCredit?: number): CreditProvider => ({
  getForeignTaxCredit: () => foreignTaxCredit,
  getEducationCredit: educationCredit !== undefined ? () => educationCredit : undefined,
});

describe('Schedule3', () => {
  describe('nonRefundableCredits', () => {
    it('should return 0 when there are no credits', () => {
      const s = new Schedule3(createProvider(0));
      expect(s.nonRefundableCredits).toBe(0);
      expect(s.foreignTaxCredit).toBe(0);
      expect(s.educationCredit).toBe(0);
    });

    it('should return the foreign tax credit amount when education credit is 0', () => {
      const s = new Schedule3(createProvider(500, 0));
      expect(s.foreignTaxCredit).toBe(500);
      expect(s.educationCredit).toBe(0);
      expect(s.nonRefundableCredits).toBe(500);
    });

    it('should return the education credit amount when foreign tax credit is 0', () => {
      const s = new Schedule3(createProvider(0, 2000));
      expect(s.foreignTaxCredit).toBe(0);
      expect(s.educationCredit).toBe(2000);
      expect(s.nonRefundableCredits).toBe(2000);
    });

    it('should sum both foreign tax credit and education credit', () => {
      const s = new Schedule3(createProvider(1500, 2000));
      expect(s.foreignTaxCredit).toBe(1500);
      expect(s.educationCredit).toBe(2000);
      expect(s.nonRefundableCredits).toBe(3500);
    });

    it('should handle large credit amounts', () => {
      const s = new Schedule3(createProvider(10000, 2000));
      expect(s.nonRefundableCredits).toBe(12000);
    });
  });
});
