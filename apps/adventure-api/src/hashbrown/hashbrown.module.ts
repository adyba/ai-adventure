import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HashbrownController } from './hashbrown.controller';
import { HashbrownService } from './hashbrown.service';

@Module({
  imports: [ConfigModule],
  controllers: [HashbrownController],
  providers: [HashbrownService],
  exports: [HashbrownService],
})
export class HashbrownModule {}
