import { Module } from '@nestjs/common';
import { GameController } from './game.controller';
import { GameService } from './game.service';
import { DiceService } from './dice.service';
import { GeminiService } from './gemini.service';

@Module({
  controllers: [GameController],
  providers: [GameService, DiceService, GeminiService],
})
export class GameModule {}
