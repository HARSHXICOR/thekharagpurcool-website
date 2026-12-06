import { Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { newConfirmationCode, parseSignedRequest } from './signed-request';

export type DeletionPlatform = 'instagram' | 'facebook';
export type DeletionKind = 'deletion' | 'deauthorize';

const DEFAULT_SITE_URL = 'https://thekharagpurcool.vercel.app';

/**
 * Handles Meta's data deletion and deauthorize callbacks.
 *
 * Instagram (Instagram Login app, META_APP_SECRET): the account and everything synced for it
 * (tokens, media, metrics, follower and audience snapshots) is deleted. Those tables cascade.
 * Facebook (Facebook Login app, FACEBOOK_APP_SECRET): the linked Page, its token and its views
 * are removed from the Instagram accounts that person connected it to.
 *
 * Both kinds delete: when someone removes the app, we no longer have a reason to keep the data.
 */
@Injectable()
export class DataDeletionService {
  constructor(private readonly prisma: PrismaService) {}

  async handleCallback(platform: DeletionPlatform, kind: DeletionKind, signedRequest: unknown) {
    const secret = platform === 'instagram' ? process.env.META_APP_SECRET : process.env.FACEBOOK_APP_SECRET;
    const payload = parseSignedRequest(signedRequest, [secret]);
    if (!payload) {
      throw new UnauthorizedException('Invalid signed_request.');
    }

    const request = await this.prisma.dataDeletionRequest.create({
      data: {
        confirmationCode: newConfirmationCode(),
        platform,
        kind,
        platformUserId: payload.user_id,
      },
    });

    const accountsAffected =
      platform === 'instagram'
        ? await this.deleteInstagramUser(payload.user_id)
        : await this.removeFacebookUser(payload.user_id);

    await this.prisma.dataDeletionRequest.update({
      where: { id: request.id },
      data: { status: 'completed', accountsAffected, completedAt: new Date() },
    });

    return {
      url: `${this.siteUrl()}/data-deletion?code=${request.confirmationCode}`,
      confirmation_code: request.confirmationCode,
    };
  }

  /** Public status lookup by confirmation code. Reveals nothing but the request's state. */
  async getStatus(code: string) {
    const request = await this.prisma.dataDeletionRequest.findUnique({
      where: { confirmationCode: String(code).toUpperCase() },
      select: { confirmationCode: true, status: true, requestedAt: true, completedAt: true },
    });
    if (!request) {
      throw new NotFoundException('No deletion request with this code.');
    }
    return request;
  }

  private async deleteInstagramUser(instagramUserId: string) {
    const result = await this.prisma.instagramAccount.deleteMany({ where: { instagramUserId } });
    return result.count;
  }

  private async removeFacebookUser(facebookUserId: string) {
    const result = await this.prisma.instagramAccount.updateMany({
      where: { facebookUserId },
      data: {
        facebookUserId: null,
        facebookPageId: null,
        facebookPageName: null,
        facebookPageTokenCiphertext: null,
        facebookPageTokenIv: null,
        facebookPageTokenAuthTag: null,
        facebookConnectedAt: null,
        facebookViews30d: null,
        facebookInsightsSyncedAt: null,
        facebookSyncError: null,
      },
    });
    return result.count;
  }

  private siteUrl() {
    const configured = process.env.PUBLIC_SITE_URL || process.env.FRONTEND_ORIGIN?.split(',')[0];
    return (configured?.trim() || DEFAULT_SITE_URL).replace(/\/+$/, '');
  }
}
