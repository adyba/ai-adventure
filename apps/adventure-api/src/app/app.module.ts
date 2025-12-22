import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { StoryModule } from './story/story.module';
import { ChatModule } from '../chat/chat.module';
import { TestController } from './test.controller';

@Module({
  imports: [StoryModule, ChatModule],
  controllers: [AppController, TestController],
  providers: [AppService],
})
export class AppModule {}
