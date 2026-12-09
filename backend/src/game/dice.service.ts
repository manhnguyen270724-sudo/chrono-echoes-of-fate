import { Injectable } from '@nestjs/common';
import { DiceOutcome, DiceRollResult, RiskLevel } from './game.types';

@Injectable()
export class DiceService {
  shouldRollDice(riskLevel: RiskLevel): boolean {
    return riskLevel === 'MEDIUM' || riskLevel === 'HIGH' || riskLevel === 'CUSTOM';
  }

  evaluateRoll(roll: number): DiceRollResult {
    let outcome: DiceOutcome;
    let label: string;

    if (roll <= 1) {
      outcome = 'CRITICAL_FAIL';
      label = 'Thất bại thảm hại';
    } else if (roll <= 9) {
      outcome = 'FAIL';
      label = 'Thất bại';
    } else if (roll <= 17) {
      outcome = 'SUCCESS';
      label = 'Thành công';
    } else {
      outcome = 'CRITICAL_SUCCESS';
      label = 'Thành công xuất sắc';
    }

    return { roll, outcome, label };
  }

  rollD20(): DiceRollResult {
    const roll = Math.floor(Math.random() * 20) + 1;
    return this.evaluateRoll(roll);
  }
}
