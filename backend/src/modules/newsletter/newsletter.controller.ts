import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { NewsletterService } from './newsletter.service';
import { NewsletterTokenDto, SubscribeDto } from './dto/subscribe.dto';
import { Public } from '../auth/decorators/public.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

function clientIp(req: Request) {
  const forwarded = req.headers['x-forwarded-for'];
  const first = (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(',')[0]?.trim();
  return first || req.ip || 'unknown';
}

@Controller()
export class NewsletterController {
  constructor(private readonly newsletterService: NewsletterService) {}

  @Public()
  @Post('newsletter/subscribe')
  @HttpCode(HttpStatus.OK)
  subscribe(@Body() dto: SubscribeDto, @Req() req: Request) {
    return this.newsletterService.subscribe(dto, clientIp(req));
  }

  @Public()
  @Post('newsletter/confirm')
  @HttpCode(HttpStatus.OK)
  confirm(@Body() dto: NewsletterTokenDto) {
    return this.newsletterService.confirm(dto.token);
  }

  @Public()
  @Post('newsletter/unsubscribe')
  @HttpCode(HttpStatus.OK)
  unsubscribe(@Body() dto: NewsletterTokenDto) {
    return this.newsletterService.unsubscribe(dto.token);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @Get('admin/newsletter/subscribers')
  list() {
    return this.newsletterService.listSubscribers();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @Delete('admin/newsletter/subscribers/:id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.newsletterService.removeSubscriber(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @Post('admin/newsletter/send-post/:postId')
  @HttpCode(HttpStatus.OK)
  sendPost(@Param('postId', ParseUUIDPipe) postId: string) {
    return this.newsletterService.sendPost(postId);
  }
}
