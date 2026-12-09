import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { WorldId } from '../game.types';

export class StartGameDto {
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập tên nhân vật.' })
  @MaxLength(40)
  playerName: string;

  @IsIn(['SCIFI', 'SCHOOL'])
  world: WorldId;

  @IsString()
  @IsNotEmpty()
  characterClass: string;

  @IsOptional()
  @IsString()
  classDescription?: string;

  @IsOptional()
  @IsString()
  startingItem?: string;

  @IsString()
  @IsNotEmpty()
  perk: string;

  @IsString()
  @IsNotEmpty()
  flaw: string;
}
