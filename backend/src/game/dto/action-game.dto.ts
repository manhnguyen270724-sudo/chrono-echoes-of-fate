import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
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
}
