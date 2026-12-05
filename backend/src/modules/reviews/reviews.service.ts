import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { ReviewStatus, SubmitReviewDto } from './dto/review.dto';

const OWN_REVIEW_FIELDS = {
  id: true,
  rating: true,
  quote: true,
  clientRole: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  reviewedAt: true,
} as const;

@Injectable()
export class ReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  async getOwnReview(userId: string) {
    return this.prisma.testimonial.findFirst({
      where: { userId, deletedAt: null },
      select: OWN_REVIEW_FIELDS,
    });
  }

  /** Creates or edits the client's review. Every change goes back to admin approval. */
  async submitOwnReview(userId: string, dto: SubmitReviewDto) {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: {
        fullName: true,
        avatarUrl: true,
        memberships: {
          where: { status: 'active' },
          orderBy: { createdAt: 'asc' },
          take: 1,
          select: { organization: { select: { name: true } } },
        },
      },
    });
    const data = {
      clientName: user.fullName,
      clientRole: dto.clientRole || 'Client',
      organizationName: user.memberships[0]?.organization.name ?? null,
      avatarUrl: user.avatarUrl,
      rating: dto.rating,
      quote: dto.comment,
      status: 'pending',
      reviewedAt: null,
      deletedAt: null,
    };
    return this.prisma.testimonial.upsert({
      where: { userId },
      create: { ...data, userId },
      update: data,
      select: OWN_REVIEW_FIELDS,
    });
  }

  async deleteOwnReview(userId: string) {
    const review = await this.prisma.testimonial.findFirst({
      where: { userId, deletedAt: null },
    });
    if (!review) throw new NotFoundException('You have not written a review yet.');
    await this.prisma.testimonial.update({
      where: { id: review.id },
      data: { deletedAt: new Date(), status: 'archived' },
    });
  }

  async listForAdmin(status?: ReviewStatus) {
    const [reviews, counts] = await Promise.all([
      this.prisma.testimonial.findMany({
        where: { userId: { not: null }, deletedAt: null, ...(status ? { status } : {}) },
        orderBy: { updatedAt: 'desc' },
        select: {
          ...OWN_REVIEW_FIELDS,
          clientName: true,
          organizationName: true,
          user: { select: { email: true } },
        },
      }),
      this.prisma.testimonial.groupBy({
        by: ['status'],
        where: { userId: { not: null }, deletedAt: null },
        _count: { _all: true },
      }),
    ]);
    return {
      reviews,
      counts: Object.fromEntries(counts.map((c) => [c.status, c._count._all])),
    };
  }

  async moderate(id: string, status: 'published' | 'rejected') {
    const review = await this.prisma.testimonial.findFirst({
      where: { id, userId: { not: null }, deletedAt: null },
    });
    if (!review) throw new NotFoundException('Review not found.');
    return this.prisma.testimonial.update({
      where: { id },
      data: { status, reviewedAt: new Date() },
      select: OWN_REVIEW_FIELDS,
    });
  }
}
