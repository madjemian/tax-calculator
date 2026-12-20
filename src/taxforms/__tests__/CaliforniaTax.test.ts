import { CaliforniaTax } from '../CaliforniaTax';
import { UserInputStore } from '../../stores/UserInputStore';

describe('CaliforniaTax', () => {
    let store: UserInputStore;
    let caTax: CaliforniaTax;

    beforeEach(() => {
        store = new UserInputStore();
        // Clear default W2 entries created in constructor
        store.w2Income = [];
        caTax = new CaliforniaTax(store);
    });

    const setIncome = (amount: number) => {
        // Reset income (add 2026 CA standard deduction of $11,800 so taxable base === amount)
        store.w2Income = [];
        store.addW2Income('Test Income', amount + 11800);
    };

    it('should calculate 0 tax for 0 income', () => {
        setIncome(0);
        expect(caTax.calculateFullCATax()).toBeCloseTo(0, 2);
    });

    it('should calculate correct tax at first bracket max (22912)', () => {
        // Max bracket 1: 22912 @ 1%
        // Tax: 22912 * 0.01 = 229.12
        setIncome(22912);
        expect(caTax.calculateFullCATax()).toBeCloseTo(229.12, 2);
    });

    it('should calculate correct tax at second bracket max (54314)', () => {
        // Bracket 2: 22912 - 54314 @ 2%
        // Prev Tax: 229.12
        // This bracket: (54314 - 22912) * 0.02 = 628.04
        // Total: 857.16
        setIncome(54314);
        expect(caTax.calculateFullCATax()).toBeCloseTo(857.16, 2);
    });

    it('should calculate correct tax at third bracket max (85722)', () => {
        // Bracket 3: 54314 - 85722 @ 4%
        // Prev Tax: 857.16
        // This bracket: (85722 - 54314) * 0.04 = 1256.32
        // Total: 2113.48
        setIncome(85722);
        expect(caTax.calculateFullCATax()).toBeCloseTo(2113.48, 2);
    });

    it('should calculate correct tax at fourth bracket max (118996)', () => {
        // Bracket 4: 85722 - 118996 @ 6%
        // Prev Tax: 2113.48
        // This bracket: (118996 - 85722) * 0.06 = 1996.44
        // Total: 4109.92
        setIncome(118996);
        expect(caTax.calculateFullCATax()).toBeCloseTo(4109.92, 2);
    });

    it('should calculate correct tax at fifth bracket max (150394)', () => {
        // Bracket 5: 118996 - 150394 @ 8%
        // Prev Tax: 4109.92
        // This bracket: (150394 - 118996) * 0.08 = 2511.84
        // Total: 6621.76
        setIncome(150394);
        expect(caTax.calculateFullCATax()).toBeCloseTo(6621.76, 2);
    });

    it('should calculate correct tax at sixth bracket max (768218)', () => {
        // Bracket 6: 150394 - 768218 @ 9.3%
        // Prev Tax: 6621.76
        // This bracket: (768218 - 150394) * 0.093 = 57457.632
        // Total: 64079.39
        setIncome(768218);
        expect(caTax.calculateFullCATax()).toBeCloseTo(64079.39, 2);
    });

    it('should calculate correct tax at seventh bracket max (921854)', () => {
        // Bracket 7: 768218 - 921854 @ 10.3%
        // Prev Tax: 64079.39
        // This bracket: (921854 - 768218) * 0.103 = 15824.508
        // Total: 79903.90
        setIncome(921854);
        expect(caTax.calculateFullCATax()).toBeCloseTo(79903.90, 2);
    });

    it('should calculate correct tax at eighth bracket max (1536426)', () => {
        // Bracket 8: 921854 - 1536426 @ 11.3%
        // Prev Tax: 79903.90
        // This bracket: (1536426 - 921854) * 0.113 = 69446.636
        // Total: 149350.54
        setIncome(1536426);
        expect(caTax.calculateFullCATax()).toBeCloseTo(149350.54, 2);
    });

    it('should calculate correct tax well into the top bracket (2000000)', () => {
        // Top Bracket: > 1536426 @ 12.3%
        // Prev Tax: 149350.54
        // Taxable in top bracket: 2000000 - 1536426 = 463574
        // Tax on top: 463574 * 0.123 = 57019.602
        // Total: 149350.54 + 57019.602 = 206370.142
        setIncome(2000000);
        expect(caTax.calculateFullCATax()).toBeCloseTo(206370.14, 2);
    });
});

describe('CaliforniaTax - calculateActualCATax and getters', () => {
    let store: UserInputStore;
    let caTax: CaliforniaTax;

    beforeEach(() => {
        store = new UserInputStore();
        store.w2Income = [];
        caTax = new CaliforniaTax(store);
    });

    describe('calculateActualCATax', () => {
        it('should return 0 when ratio is 0 (no CA days)', () => {
            store.addW2Income('Test', 100000, 0, 0);
            expect(caTax.calculateActualCATax()).toBe(0);
        });

        it('should equal full CA tax when ratio is 1 (all days in CA)', () => {
            store.addW2Income('Test', 100000, 0, 365);
            expect(caTax.calculateActualCATax()).toBeCloseTo(caTax.calculateFullCATax(), 5);
        });

        it('should be half of full CA tax when half the year in CA', () => {
            store.addW2Income('Test', 100000, 0, 182);
            const fullTax = caTax.calculateFullCATax();
            const actualTax = caTax.calculateActualCATax();
            const expectedRatio = (100000 * (182 / 365)) / 100000;
            expect(actualTax).toBeCloseTo(fullTax * expectedRatio, 2);
        });

        it('should return 0 when there is no income', () => {
            expect(caTax.calculateActualCATax()).toBe(0);
        });
    });

    describe('fullTaxableIncome getter', () => {
        it('should return the CA calculation base (W2 - CA deduction; HSA is not deductible in CA)', () => {
            store.addW2Income('Test', 80000);
            store.hsaContribution = 5000;
            // totalCACalculationBase = 80000 - 11800 (2026 CA standard deduction) = 68200
            expect(caTax.fullTaxableIncome).toBe(68200);
        });

        it('should return 0 when income is 0', () => {
            expect(caTax.fullTaxableIncome).toBe(0);
        });

        it('should return 0 (not negative) when deductions exceed income', () => {
            store.hsaContribution = 50000; // deductions > income
            expect(caTax.fullTaxableIncome).toBe(0);
        });
    });

    describe('caTaxableAmount getter', () => {
        it('should return total CA taxable income', () => {
            store.addW2Income('Test', 100000, 0, 365);
            expect(caTax.caTaxableAmount).toBe(100000);
        });

        it('should return 0 when no CA income', () => {
            store.addW2Income('Test', 100000, 0, 0);
            expect(caTax.caTaxableAmount).toBe(0);
        });
    });

    describe('caRatio getter', () => {
        it('should return 1.0 when fully CA-sourced', () => {
            store.addW2Income('Test', 100000, 0, 365);
            expect(caTax.caRatio).toBe(1.0);
        });

        it('should return 0 when no CA income', () => {
            store.addW2Income('Test', 100000, 0, 0);
            expect(caTax.caRatio).toBe(0);
        });

        it('should return partial ratio for partial CA work', () => {
            store.addW2Income('Test', 100000, 0, 182);
            expect(caTax.caRatio).toBeGreaterThan(0);
            expect(caTax.caRatio).toBeLessThan(1);
        });
    });
});
