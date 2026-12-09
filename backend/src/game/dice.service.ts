import { Injectable } from '@nestjs/common';
import {
  DiceOutcome,
  DiceRollResult,
  DifficultyMode,
  RiskLevel,
} from './game.types';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

@Injectable()
export class DiceService {
  shouldRollDice(riskLevel: RiskLevel): boolean {
    return (
      riskLevel === 'MEDIUM' || riskLevel === 'HIGH' || riskLevel === 'CUSTOM'
    );
  }

  evaluateRoll(
    roll: number,
    modifier = 0,
    bonusReason: string | null = null,
    difficulty: DifficultyMode = 'NORMAL',
  ): DiceRollResult {
    const total = clamp(roll + modifier, 1, 20);
    const successThreshold = difficulty === 'NIGHTMARE' ? 12 : 10;
    let outcome: DiceOutcome;
    let label: string;

    // Natural 1 is always Critical Fail; Natural 20 is always Critical Success
    if (roll <= 1) {
      outcome = 'CRITICAL_FAIL';
      label = 'Thất bại thảm hại';
    } else if (roll >= 20) {
      outcome = 'CRITICAL_SUCCESS';
      label = 'Thành công xuất sắc';
    } else if (total <= 1) {
      outcome = 'CRITICAL_FAIL';
      label = 'Thất bại thảm hại';
    } else if (total < successThreshold) {
      outcome = 'FAIL';
      label = 'Thất bại';
    } else if (total <= 17) {
      outcome = 'SUCCESS';
      label = 'Thành công';
    } else {
      outcome = 'CRITICAL_SUCCESS';
      label = 'Thành công xuất sắc';
    }

    return { roll, modifier, total, bonusReason, outcome, label };
  }

  rollD20(
    modifier = 0,
    bonusReason: string | null = null,
    difficulty: DifficultyMode = 'NORMAL',
  ): DiceRollResult {
    const roll = Math.floor(Math.random() * 20) + 1;
    return this.evaluateRoll(roll, modifier, bonusReason, difficulty);
  }
}
