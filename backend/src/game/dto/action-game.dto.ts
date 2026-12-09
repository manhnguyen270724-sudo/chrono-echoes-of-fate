import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { RiskLevel } from '../game.types';

export class ActionGameDto {
  @IsString()
  @IsNotEmpty()
  sessionId: string;

  @IsString()
  @IsNotEmpty({ message: 'Hành động không được để trống.' })
  @MaxLength(300)
  actionText: string;

  @IsIn(['LOW', 'MEDIUM', 'HIGH', 'CUSTOM'])
  riskLevel: RiskLevel;

  @IsOptional()
  @IsString()
  requiredItem?: string | null;

  @IsOptional()
  @IsInt()
  @Min(-4)
  @Max(5)
  skillBonus?: number;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  skillLabel?: string | null;
}
