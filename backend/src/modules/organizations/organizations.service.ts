import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class OrganizationsService {
  constructor(private readonly prisma: PrismaService) {}

  async getMyOrganizations(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { defaultRole: true },
    });

    const isAdmin =
      user &&
      ['super_admin', 'admin', 'account_manager'].includes(user.defaultRole);
    if (isAdmin) {
      const allOrgs = await this.prisma.organization.findMany({
        where: { deletedAt: null },
        select: {
          id: true,
          name: true,
          slug: true,
          industry: true,
          instagramHandle: true,
          status: true,
          createdAt: true,
          instagramAccounts: {
            where: { status: 'active' },
            select: { id: true, username: true },
          },
        },
      });
      return allOrgs.map((org) => ({
        organization: org,
        role: 'admin',
        joinedAt: org.createdAt,
      }));
    }

    const memberships = await this.prisma.organizationMembership.findMany({
      where: {
        userId,
        status: 'active',
      },
      include: {
        organization: {
          select: {
            id: true,
            name: true,
            slug: true,
            industry: true,
            instagramHandle: true,
            status: true,
            createdAt: true,
            instagramAccounts: {
              where: { status: 'active' },
              select: { id: true, username: true },
            },
          },
        },
      },
    });

    return memberships.map((m) => ({
      organization: m.organization,
      role: m.role,
      joinedAt: m.createdAt,
    }));
  }

  async getDashboardSummary(orgId: string) {
    const organization = await this.prisma.organization.findUnique({
      where: { id: orgId },
      include: {
        instagramAccounts: {
          where: { status: 'active' },
        },
        campaigns: {
          where: { deletedAt: null },
          include: {
            metrics: true,
          },
        },
      },
    });

    if (!organization) {
      throw new NotFoundException('Organization not found.');
    }

    // Everything below comes from data synced from the Meta API; null means "not available".
    const activeCampaignsCount = organization.campaigns.filter(
      (c) => c.status === 'active',
    ).length;

    const accounts = organization.instagramAccounts;
    const sumOrNull = (values: (number | null)[]) => {
      const present = values.filter((v): v is number => typeof v === 'number');
      return present.length > 0 ? present.reduce((a, b) => a + b, 0) : null;
    };

    const totalFollowers = sumOrNull(accounts.map((a) => a.followersCount));
    const monthlyReach = sumOrNull(accounts.map((a) => a.reach30d));

    // Engagement rate = average (likes + comments) per recent post / followers.
    let engagementRate: number | null = null;
    if (accounts.length > 0 && totalFollowers) {
      const recentMedia = await this.prisma.instagramMedia.findMany({
        where: { instagramAccountId: { in: accounts.map((a) => a.id) } },
        orderBy: { publishedAt: 'desc' },
        take: 25,
        select: { likeCount: true, commentsCount: true },
      });
      if (recentMedia.length > 0) {
        const interactions = recentMedia.reduce(
          (sum, m) => sum + (m.likeCount ?? 0) + (m.commentsCount ?? 0),
          0,
        );
        engagementRate = Number(
          ((interactions / recentMedia.length / totalFollowers) * 100).toFixed(
            2,
          ),
        );
      }
    }

    return {
      totalFollowers,
      engagementRate,
      monthlyReach,
      paidCollabs: organization.campaigns.length,
      activeCampaigns: activeCampaignsCount,
      organizationName: organization.name,
      slug: organization.slug,
    };
  }
}
