import { DiceService } from './dice.service';

describe('DiceService', () => {
  let service: DiceService;

  beforeEach(() => {
    service = new DiceService();
  });

  it('should require dice roll for MEDIUM, HIGH, and CUSTOM risk levels only', () => {
    expect(service.shouldRollDice('LOW')).toBe(false);
    expect(service.shouldRollDice('MEDIUM')).toBe(true);
    expect(service.shouldRollDice('HIGH')).toBe(true);
    expect(service.shouldRollDice('CUSTOM')).toBe(true);
  });

  it('should classify D20 roll boundaries accurately in NORMAL and NIGHTMARE', () => {
    expect(service.evaluateRoll(1).outcome).toBe('CRITICAL_FAIL');
    expect(service.evaluateRoll(9).outcome).toBe('FAIL');
    expect(service.evaluateRoll(10).outcome).toBe('SUCCESS');
    expect(service.evaluateRoll(18).outcome).toBe('CRITICAL_SUCCESS');

    // NIGHTMARE requires 12+ for SUCCESS
    expect(service.evaluateRoll(10, 0, null, 'NIGHTMARE').outcome).toBe('FAIL');
    expect(service.evaluateRoll(11, 0, null, 'NIGHTMARE').outcome).toBe('FAIL');
    expect(service.evaluateRoll(12, 0, null, 'NIGHTMARE').outcome).toBe('SUCCESS');
  });

  it('should apply modifiers while preserving Natural 1 and Natural 20', () => {
    const boosted = service.evaluateRoll(8, 3, '+3 Thiết bị bẻ khóa');
    expect(boosted.total).toBe(11);
    expect(boosted.outcome).toBe('SUCCESS');

    const nat1 = service.evaluateRoll(1, 5, '+5 Bonus');
    expect(nat1.outcome).toBe('CRITICAL_FAIL');

    const nat20 = service.evaluateRoll(20, -3, '-3 Penalty');
    expect(nat20.outcome).toBe('CRITICAL_SUCCESS');
  });

  it('should always roll within 1..20', () => {
    for (let i = 0; i < 100; i++) {
      const result = service.rollD20();
      expect(result.roll).toBeGreaterThanOrEqual(1);
      expect(result.roll).toBeLessThanOrEqual(20);
    }
  });
});
