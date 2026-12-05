import { Module } from '@nestjs/common';
import { NewsletterService } from './newsletter.service';
import { NewsletterController } from './newsletter.controller';
import { MailService } from './mail.service';

@Module({
  controllers: [NewsletterController],
  providers: [NewsletterService, MailService],
  exports: [NewsletterService],
})
export class NewsletterModule {}
