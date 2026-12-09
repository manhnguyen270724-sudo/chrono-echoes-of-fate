import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { GameService } from './game.service';
import { StartGameDto } from './dto/start-game.dto';
import { ActionGameDto } from './dto/action-game.dto';
import { UseItemDto } from './dto/use-item.dto';
import { WorldId } from './game.types';

@Controller('game')
export class GameController {
  constructor(private readonly gameService: GameService) {}

  @Get('worlds')
  getWorlds() {
    return this.gameService.getWorlds();
  }

  @Get('codex')
  getCodex() {
    return this.gameService.getCodex();
  }

  @Get('roll-character')
  rollCharacter(@Query('world') world: string) {
    if (world !== 'SCIFI' && world !== 'SCHOOL') {
      throw new BadRequestException(
        'Tham số world phải là SCIFI hoặc SCHOOL.',
      );
    }
    return this.gameService.rollCharacter(world as WorldId);
  }

  @Post('start')
  startGame(@Body() dto: StartGameDto) {
    return this.gameService.startGame(dto);
  }

  @Post('action')
  takeAction(@Body() dto: ActionGameDto) {
    return this.gameService.takeAction(dto);
  }

  @Post(':sessionId/echo-reroll')
  echoReroll(@Param('sessionId') sessionId: string) {
    return this.gameService.echoReroll(sessionId);
  }

  @Post(':sessionId/use-item')
  useItem(@Param('sessionId') sessionId: string, @Body() dto: UseItemDto) {
    return this.gameService.useItem(sessionId, dto.itemName);
  }

  @Get('saves')
  getSaves() {
    return this.gameService.getSaves();
  }

  @Get(':sessionId')
  getSession(@Param('sessionId') sessionId: string) {
    return this.gameService.getSession(sessionId);
  }

  @Delete(':sessionId')
  deleteSession(@Param('sessionId') sessionId: string) {
    return this.gameService.deleteSession(sessionId);
  }
}
