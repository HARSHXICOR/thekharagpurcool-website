import {
  Controller,
  Get,
  Post,
  Query,
  Param,
  Headers,
  Req,
  Body,
  UseGuards,
  UnauthorizedException,
  ForbiddenException,
  NotFoundException,
  HttpCode,
  HttpStatus,
  ParseUUIDPipe,
  Res,
} from '@nestjs/common';
import * as crypto from 'crypto';
import * as express from 'express';
import { MetaService } from './meta.service';
import { FacebookPageService } from './facebook-page.service';
import { DataDeletionService, type DeletionKind, type DeletionPlatform } from './data-deletion.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { GetUser } from '../auth/decorators/get-user.decorator';
import { Public } from '../auth/decorators/public.decorator';

@Controller('meta')
export class MetaController {
  /**
   * Scheduled Instagram sync for serverless hosting (Vercel Cron sends
   * "Authorization: Bearer $CRON_SECRET"). Refused when CRON_SECRET is not set.
   */
  @Public()
  @Get('cron/sync')
  async cronSync(@Headers('authorization') authorization: string | undefined) {
    const secret = process.env.CRON_SECRET;
    const expected = Buffer.from(`Bearer ${secret ?? ''}`);
    const given = Buffer.from(authorization ?? '');
    if (!secret || given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) {
      throw new UnauthorizedException();
    }
    await this.metaService.syncRecentMediaAndInsights();
    return { ok: true };
  }

  constructor(
    private readonly metaService: MetaService,
    private readonly facebookPages: FacebookPageService,
    private readonly dataDeletionService: DataDeletionService,
  ) {}

  /** Facebook Login link that attaches the Facebook Page linked to this Instagram account. Admins only. */
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @Get('accounts/:id/facebook/connect-url')
  async getFacebookConnectUrl(
    @Param('id', ParseUUIDPipe) id: string,
    @GetUser() user: any,
  ) {
    await this.metaService.assertCanViewAccount(user, id);
    const account = await this.metaService.getProfile(id);
    const state = this.metaService.createState(
      account.organizationId,
      user.id,
      id,
    );
    return { url: this.facebookPages.getConnectUrl(state) };
  }

  @Public()
  @Get('facebook/callback')
  async handleFacebookCallback(
    @Query('code') code: string,
    @Query('state') state: string,
    @Res() res: express.Response,
  ) {
    const frontendOrigin =
      process.env.FRONTEND_ORIGIN || 'https://thekharagpurcool.vercel.app';
    const target = new URL('/dashboard', frontendOrigin);
    if (!code || !state) {
      target.searchParams.set('facebook_error', 'cancelled');
      return res.redirect(target.toString());
    }
    try {
      const { accountId } = this.metaService.verifyState(state);
      if (!accountId) {
        throw new Error('Invalid state parameter.');
      }
      const result = await this.facebookPages.handleCallback(code, accountId);
      target.searchParams.set('facebook_connected', result.pageName);
    } catch (error) {
      target.searchParams.set(
        'facebook_error',
        error instanceof Error ? error.message : 'Facebook connection failed.',
      );
    }
    return res.redirect(target.toString());
  }

  @UseGuards(JwtAuthGuard)
  @Get('connect-url')
  async getConnectUrl(
    @Query('orgId') orgId: string,
    @GetUser('id') userId: string,
    @GetUser() user: any,
  ) {
    if (!orgId) {
      throw new ForbiddenException('orgId parameter is required.');
    }

    // Tenant check
    if (user.defaultRole === 'client_user') {
      const belongs = user.memberships.some(
        (m: any) => m.organizationId === orgId,
      );
      if (!belongs) {
        throw new ForbiddenException('Access denied.');
      }
    }

    const url = this.metaService.getConnectUrl(orgId, userId);
    return { url };
  }

  @Public() // Webhook callback is public
  @Get('callback')
  async handleCallback(
    @Query('code') code: string,
    @Query('state') state: string,
    @Res() res: express.Response,
  ) {
    if (!code || !state) {
      // User cancelled on Instagram, or the request didn't come from Meta.
      const frontendOrigin =
        process.env.FRONTEND_ORIGIN || 'https://thekharagpurcool.vercel.app';
      return res.redirect(
        `${frontendOrigin}/dashboard?instagram_error=cancelled`,
      );
    }
    const frontendOrigin =
      process.env.FRONTEND_ORIGIN || 'https://thekharagpurcool.vercel.app';
    const target = new URL('/dashboard', frontendOrigin);
    try {
      const account = await this.metaService.handleCallback(code, state);
      target.searchParams.set('connected', 'true');
      target.searchParams.set('username', account.username);
    } catch (error) {
      // Send the user back to the dashboard with a readable reason instead of a raw JSON error page.
      target.searchParams.set(
        'instagram_error',
        error instanceof Error ? error.message : 'Instagram connection failed.',
      );
    }
    return res.redirect(target.toString());
  }

  /** Public: the agency's latest Instagram posts and reels for the portfolio page. */
  @Public()
  @Get('portfolio')
  async getPortfolio(@Query('limit') limit?: string) {
    const parsed = Number.parseInt(limit ?? '', 10);
    return this.metaService.getPortfolioMedia(
      Number.isFinite(parsed) ? parsed : undefined,
    );
  }

  @UseGuards(JwtAuthGuard)
  @Get('accounts')
  async listAccounts(@Query('orgId') orgId: string, @GetUser() user: any) {
    if (!orgId) {
      // No organisation given: the agency's own account, the default dashboard for everyone.
      return this.metaService.listAgencyAccounts();
    }

    // Tenant check
    if (user.defaultRole === 'client_user') {
      const belongs = user.memberships.some(
        (m: any) => m.organizationId === orgId,
      );
      if (!belongs) {
        throw new ForbiddenException('Access denied.');
      }
    }

    return this.metaService.listAccounts(orgId);
  }

  @UseGuards(JwtAuthGuard)
  @Get('accounts/:id/profile')
  async getProfile(
    @Param('id', ParseUUIDPipe) id: string,
    @GetUser() user: any,
  ) {
    await this.metaService.assertCanViewAccount(user, id);
    return this.metaService.getProfile(id);
  }

  @UseGuards(JwtAuthGuard)
  @Get('accounts/:id/media')
  async getMedia(@Param('id', ParseUUIDPipe) id: string, @GetUser() user: any) {
    await this.metaService.assertCanViewAccount(user, id);
    return this.metaService.getMedia(id);
  }

  @UseGuards(JwtAuthGuard)
  @Get('accounts/:id/demographics')
  async getDemographics(
    @Param('id', ParseUUIDPipe) id: string,
    @GetUser() user: any,
  ) {
    await this.metaService.assertCanViewAccount(user, id);
    return this.metaService.getDemographics(id);
  }

  @UseGuards(JwtAuthGuard)
  @Get('accounts/:id/follower-growth')
  async getFollowerGrowth(
    @Param('id', ParseUUIDPipe) id: string,
    @GetUser() user: any,
  ) {
    await this.metaService.assertCanViewAccount(user, id);
    return this.metaService.getFollowerGrowth(id);
  }

  /**
   * Meta data deletion and deauthorize callbacks (set in the Meta app dashboard). Meta POSTs a
   * form field signed_request; deletion answers with a status URL and confirmation code.
   */
  @Public()
  @Post(':platform/data-deletion')
  @HttpCode(HttpStatus.OK)
  async dataDeletion(@Param('platform') platform: string, @Body('signed_request') signedRequest: string) {
    return this.runDeletionCallback(platform, 'deletion', signedRequest);
  }

  @Public()
  @Post(':platform/deauthorize')
  @HttpCode(HttpStatus.OK)
  async deauthorize(@Param('platform') platform: string, @Body('signed_request') signedRequest: string) {
    await this.runDeletionCallback(platform, 'deauthorize', signedRequest);
    return { success: true };
  }

  /** Public: status of a deletion request, by the confirmation code Meta showed the person. */
  @Public()
  @Get('data-deletion/:code')
  async dataDeletionStatus(@Param('code') code: string) {
    if (!/^[A-Za-z0-9]{6,32}$/.test(code)) {
      throw new NotFoundException('No deletion request with this code.');
    }
    return this.dataDeletionService.getStatus(code);
  }

  private runDeletionCallback(platform: string, kind: DeletionKind, signedRequest: string) {
    if (platform !== 'instagram' && platform !== 'facebook') {
      throw new NotFoundException();
    }
    return this.dataDeletionService.handleCallback(platform as DeletionPlatform, kind, signedRequest);
  }

  @Public()
  @Get('webhook')
  async verifyWebhook(
    @Query('hub.mode') mode: string,
    @Query('hub.verify_token') token: string,
    @Query('hub.challenge') challenge: string,
    @Res() res: express.Response,
  ) {
    const verifyToken = process.env.META_WEBHOOK_VERIFY_TOKEN;
    if (verifyToken && mode === 'subscribe' && token === verifyToken) {
      console.log('Meta webhook verification successful.');
      return res.status(200).send(challenge);
    } else {
      console.error('Meta webhook verification failed: Token mismatch.');
      return res.status(403).send('Verification token mismatch.');
    }
  }

  @Public()
  @Post('webhook')
  async handleWebhookEvent(
    @Headers('x-hub-signature-256') signature: string,
    @Req() req: any,
    @Res() res: express.Response,
  ) {
    const appSecret = process.env.META_APP_SECRET;
    const [scheme, signatureHash] = (signature || '').split('=');
    if (!appSecret || scheme !== 'sha256' || !signatureHash || !req.rawBody) {
      return res.status(401).send('Signature verification failed.');
    }

    const expectedHash = crypto
      .createHmac('sha256', appSecret)
      .update(req.rawBody)
      .digest('hex');
    const sigBuffer = Buffer.from(signatureHash, 'hex');
    const expectedBuffer = Buffer.from(expectedHash, 'hex');
    if (
      sigBuffer.length !== expectedBuffer.length ||
      !crypto.timingSafeEqual(sigBuffer, expectedBuffer)
    ) {
      return res.status(401).send('Signature verification failed.');
    }

    console.log(
      'Received Meta Webhook Event Notification:',
      JSON.stringify(req.body, null, 2),
    );

    return res.status(200).send('EVENT_RECEIVED');
  }
}
