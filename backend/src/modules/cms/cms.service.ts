import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { sniffImageType } from './blog-images';
import { ServiceDto } from './dto/service.dto';
import {
  PricingAddonsDto,
  PricingFaqsDto,
  PricingPlanDto,
} from './dto/pricing-plan.dto';
import { BlogPostDto, UpdateBlogPostDto } from './dto/blog-post.dto';
import { CaseStudyDto } from './dto/case-study.dto';
import { TestimonialDto } from './dto/testimonial.dto';

@Injectable()
export class CmsService {
  constructor(private readonly prisma: PrismaService) {}

  // ==========================================
  // 1. Services
  // ==========================================

  async getPublicServices() {
    return this.prisma.service.findMany({
      where: { isActive: true, deletedAt: null },
      orderBy: { displayOrder: 'asc' },
    });
  }

  async getServiceBySlug(slug: string) {
    const service = await this.prisma.service.findFirst({
      where: { slug, deletedAt: null },
    });
    if (!service) {
      throw new NotFoundException('Service not found.');
    }
    return service;
  }

  async upsertService(dto: ServiceDto) {
    return this.prisma.service.upsert({
      where: { slug: dto.slug },
      update: {
        name: dto.name,
        shortDescription: dto.shortDescription,
        description: dto.description,
        category: dto.category,
        displayOrder: dto.displayOrder || 0,
        isActive: dto.isActive !== undefined ? dto.isActive : true,
        metadata: dto.metadata
          ? JSON.parse(JSON.stringify(dto.metadata))
          : undefined,
      },
      create: {
        slug: dto.slug,
        name: dto.name,
        shortDescription: dto.shortDescription,
        description: dto.description,
        category: dto.category,
        displayOrder: dto.displayOrder || 0,
        isActive: dto.isActive !== undefined ? dto.isActive : true,
        metadata: dto.metadata
          ? JSON.parse(JSON.stringify(dto.metadata))
          : undefined,
      },
    });
  }

  // ==========================================
  // 2. Pricing Plans
  // ==========================================

  /** Prisma Decimals serialise as {s,e,d} objects; send plain numbers to clients. */
  private plainPrices<T extends { monthlyPrice: Prisma.Decimal | null; annualPrice: Prisma.Decimal | null }>(plan: T) {
    return {
      ...plan,
      monthlyPrice: plan.monthlyPrice === null ? null : plan.monthlyPrice.toNumber(),
      annualPrice: plan.annualPrice === null ? null : plan.annualPrice.toNumber(),
    };
  }

  async getPublicPricingPlans() {
    const plans = await this.prisma.pricingPlan.findMany({
      where: { isActive: true, deletedAt: null },
      include: {
        features: {
          orderBy: { displayOrder: 'asc' },
        },
      },
      orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }],
    });
    return plans.map((plan) => this.plainPrices(plan));
  }

  /** Everything the public /pricing page shows. */
  async getPublicPricingPage() {
    const [plans, addons, faqs] = await Promise.all([
      this.getPublicPricingPlans(),
      this.prisma.pricingAddon.findMany({
        orderBy: { displayOrder: 'asc' },
        select: { id: true, name: true, priceLabel: true },
      }),
      this.prisma.pricingFaq.findMany({
        orderBy: { displayOrder: 'asc' },
        select: { id: true, question: true, answer: true },
      }),
    ]);
    return { plans, addons, faqs };
  }

  /** Admin view: hidden plans included, deleted ones left out. */
  async getAdminPricing() {
    const [plans, addons, faqs] = await Promise.all([
      this.prisma.pricingPlan.findMany({
        where: { deletedAt: null },
        include: { features: { orderBy: { displayOrder: 'asc' } } },
        orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }],
      }),
      this.prisma.pricingAddon.findMany({ orderBy: { displayOrder: 'asc' } }),
      this.prisma.pricingFaq.findMany({ orderBy: { displayOrder: 'asc' } }),
    ]);
    return { plans: plans.map((plan) => this.plainPrices(plan)), addons, faqs };
  }

  private slugify(text: string) {
    return (
      text
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 80) || 'plan'
    );
  }

  private async uniquePlanSlug(base: string, exceptId?: string) {
    let slug = base;
    for (let n = 2; ; n++) {
      const clash = await this.prisma.pricingPlan.findUnique({ where: { slug } });
      if (!clash || clash.id === exceptId) return slug;
      slug = `${base}-${n}`.slice(0, 100);
    }
  }

  private planData(dto: PricingPlanDto) {
    return {
      name: dto.name,
      tagline: dto.tagline ?? null,
      billingModel: dto.billingModel ?? 'monthly',
      monthlyPrice: dto.monthlyPrice ?? null,
      annualPrice: dto.annualPrice ?? null,
      currency: dto.currency || 'INR',
      isFeatured: dto.isFeatured ?? false,
      isActive: dto.isActive ?? true,
      ...(dto.displayOrder !== undefined ? { displayOrder: dto.displayOrder } : {}),
    };
  }

  private async replaceFeatures(tx: Prisma.TransactionClient, planId: string, dto: PricingPlanDto) {
    if (!dto.features) return;
    await tx.planFeature.deleteMany({ where: { planId } });
    if (dto.features.length > 0) {
      await tx.planFeature.createMany({
        data: dto.features.map((f, index) => ({
          planId,
          featureText: f.featureText,
          featureType: f.featureType,
          displayOrder: index,
        })),
      });
    }
  }

  /** Creates a plan, or updates the one with the same slug. New plans go to the end of the list. */
  async upsertPricingPlan(dto: PricingPlanDto) {
    const slug = dto.slug || (await this.uniquePlanSlug(this.slugify(dto.name)));
    const last = await this.prisma.pricingPlan.aggregate({
      where: { deletedAt: null },
      _max: { displayOrder: true },
    });
    return this.prisma.$transaction(async (tx) => {
      const plan = await tx.pricingPlan.upsert({
        where: { slug },
        update: { ...this.planData(dto), deletedAt: null },
        create: {
          slug,
          ...this.planData(dto),
          displayOrder: dto.displayOrder ?? (last._max.displayOrder ?? -1) + 1,
        },
      });
      await this.replaceFeatures(tx, plan.id, dto);
      const saved = await tx.pricingPlan.findUniqueOrThrow({
        where: { id: plan.id },
        include: { features: { orderBy: { displayOrder: 'asc' } } },
      });
      return this.plainPrices(saved);
    });
  }

  async updatePricingPlan(id: string, dto: PricingPlanDto) {
    const existing = await this.prisma.pricingPlan.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new NotFoundException('Pricing plan not found');
    const slug = dto.slug ? await this.uniquePlanSlug(dto.slug, id) : existing.slug;
    return this.prisma.$transaction(async (tx) => {
      await tx.pricingPlan.update({ where: { id }, data: { slug, ...this.planData(dto) } });
      await this.replaceFeatures(tx, id, dto);
      const saved = await tx.pricingPlan.findUniqueOrThrow({
        where: { id },
        include: { features: { orderBy: { displayOrder: 'asc' } } },
      });
      return this.plainPrices(saved);
    });
  }

  /** Soft delete; the slug is freed so a new plan can reuse it. */
  async deletePricingPlan(id: string) {
    const existing = await this.prisma.pricingPlan.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new NotFoundException('Pricing plan not found');
    await this.prisma.pricingPlan.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        isActive: false,
        slug: `${existing.slug}--deleted-${Date.now()}`.slice(0, 100),
      },
    });
    return { deleted: true };
  }

  async reorderPricingPlans(ids: string[]) {
    await this.prisma.$transaction(
      ids.map((id, index) =>
        this.prisma.pricingPlan.updateMany({ where: { id, deletedAt: null }, data: { displayOrder: index } }),
      ),
    );
    return this.getAdminPricing();
  }

  /** Replaces the whole add-on list in the order given. */
  async replacePricingAddons(dto: PricingAddonsDto) {
    await this.prisma.$transaction([
      this.prisma.pricingAddon.deleteMany({}),
      this.prisma.pricingAddon.createMany({
        data: dto.items.map((item, index) => ({ ...item, displayOrder: index })),
      }),
    ]);
    return this.prisma.pricingAddon.findMany({ orderBy: { displayOrder: 'asc' } });
  }

  /** Replaces the whole FAQ list in the order given. */
  async replacePricingFaqs(dto: PricingFaqsDto) {
    await this.prisma.$transaction([
      this.prisma.pricingFaq.deleteMany({}),
      this.prisma.pricingFaq.createMany({
        data: dto.items.map((item, index) => ({ ...item, displayOrder: index })),
      }),
    ]);
    return this.prisma.pricingFaq.findMany({ orderBy: { displayOrder: 'asc' } });
  }

  // ==========================================
  // 3. Blog Posts
  // ==========================================

  private readonly blogAuthorSelect = {
    select: { id: true, fullName: true, avatarUrl: true },
  } as const;

  async getPublicBlogPosts(query: { category?: string; search?: string }) {
    const where: Prisma.BlogPostWhereInput = {
      status: 'published',
      deletedAt: null,
    };

    if (query.category) {
      where.category = query.category;
    }

    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { excerpt: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    return this.prisma.blogPost.findMany({
      where,
      orderBy: { publishedAt: 'desc' },
      include: { author: this.blogAuthorSelect },
    });
  }

  /** Public read: only published, non-deleted posts are visible. */
  async getBlogPostBySlug(slug: string) {
    const post = await this.prisma.blogPost.findFirst({
      where: { slug, status: 'published', deletedAt: null },
      select: { id: true },
    });

    if (!post) {
      throw new NotFoundException('Blog post not found.');
    }

    // Atomic view increment
    return this.prisma.blogPost.update({
      where: { id: post.id },
      data: { viewCount: { increment: 1 } },
      include: { author: this.blogAuthorSelect },
    });
  }

  /** Admin read: every non-deleted post, any status. */
  async getAdminBlogPosts(query: { status?: string; search?: string }) {
    const where: Prisma.BlogPostWhereInput = { deletedAt: null };

    if (query.status) {
      where.status = query.status;
    }

    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { slug: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    return this.prisma.blogPost.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        slug: true,
        title: true,
        excerpt: true,
        category: true,
        status: true,
        publishedAt: true,
        readTimeMinutes: true,
        viewCount: true,
        createdAt: true,
        updatedAt: true,
        author: this.blogAuthorSelect,
      },
    });
  }

  async getAdminBlogPostById(id: string) {
    const post = await this.prisma.blogPost.findFirst({
      where: { id, deletedAt: null },
      include: { author: this.blogAuthorSelect },
    });

    if (!post) {
      throw new NotFoundException('Blog post not found.');
    }

    return post;
  }

  /** Stores an uploaded cover image after checking it really is a jpeg/png/webp/gif. */
  async saveBlogImage(buffer: Buffer, userId: string) {
    const mimeType = sniffImageType(buffer);
    if (!mimeType) {
      throw new BadRequestException('Only JPG, PNG, WebP or GIF images can be uploaded.');
    }
    const image = await this.prisma.blogImage.create({
      data: { mimeType, sizeBytes: buffer.length, data: buffer, uploadedById: userId },
      select: { id: true },
    });
    return { id: image.id, url: `/api/blog-images/${image.id}` };
  }

  async getBlogImage(id: string) {
    const image = await this.prisma.blogImage.findUnique({
      where: { id },
      select: { mimeType: true, data: true },
    });
    if (!image) throw new NotFoundException('Image not found');
    return image;
  }

  async createBlogPost(dto: BlogPostDto, authorId: string) {
    const status = dto.status || 'draft';

    try {
      return await this.prisma.blogPost.create({
        data: {
          slug: dto.slug,
          title: dto.title,
          excerpt: dto.excerpt,
          content: dto.content as Prisma.InputJsonValue,
          featuredImageUrl: dto.featuredImageUrl,
          category: dto.category,
          tags: dto.tags || [],
          authorId,
          status,
          publishedAt: status === 'published' ? new Date() : null,
          seoTitle: dto.seoTitle,
          seoDescription: dto.seoDescription,
          readTimeMinutes:
            dto.readTimeMinutes ?? this.estimateReadTime(dto.content),
        },
      });
    } catch (error) {
      this.rethrowSlugConflict(error);
    }
  }

  async updateBlogPost(id: string, dto: UpdateBlogPostDto) {
    const existing = await this.getAdminBlogPostById(id);

    // Keep the original publish date; only stamp it the first time a post goes live.
    const publishedAt =
      dto.status === 'published' && !existing.publishedAt
        ? new Date()
        : undefined;

    try {
      return await this.prisma.blogPost.update({
        where: { id },
        data: {
          title: dto.title,
          slug: dto.slug,
          excerpt: dto.excerpt,
          content: dto.content
            ? (dto.content as Prisma.InputJsonValue)
            : undefined,
          featuredImageUrl: dto.featuredImageUrl,
          category: dto.category,
          tags: dto.tags,
          status: dto.status,
          publishedAt,
          seoTitle: dto.seoTitle,
          seoDescription: dto.seoDescription,
          readTimeMinutes:
            dto.readTimeMinutes ??
            (dto.content ? this.estimateReadTime(dto.content) : undefined),
        },
      });
    } catch (error) {
      this.rethrowSlugConflict(error);
    }
  }

  async publishBlogPost(id: string) {
    return this.updateBlogPost(id, { status: 'published' });
  }

  /** Soft delete; frees the slug so it can be reused. */
  async deleteBlogPost(id: string) {
    const existing = await this.getAdminBlogPostById(id);

    await this.prisma.blogPost.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        status: 'archived',
        slug: `${existing.slug}--deleted-${Date.now()}`.slice(0, 160),
      },
    });
  }

  private estimateReadTime(content: unknown): number {
    const rawBody =
      content && typeof content === 'object' && 'body' in content
        ? content.body
        : undefined;
    const body =
      typeof rawBody === 'string' ? rawBody : JSON.stringify(content ?? '');
    const words = body.trim().split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.round(words / 200));
  }

  private rethrowSlugConflict(error: unknown): never {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new ConflictException('A blog post with this slug already exists.');
    }
    throw error;
  }

  // ==========================================
  // 4. Case Studies
  // ==========================================

  async getPublicCaseStudies() {
    return this.prisma.caseStudy.findMany({
      where: { status: 'published', deletedAt: null },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async getCaseStudyBySlug(slug: string) {
    const study = await this.prisma.caseStudy.findFirst({
      where: { slug, deletedAt: null },
    });
    if (!study) {
      throw new NotFoundException('Case study not found.');
    }
    return study;
  }

  async createCaseStudy(dto: CaseStudyDto) {
    return this.prisma.caseStudy.create({
      data: {
        slug: dto.slug,
        title: dto.title,
        clientDisplayName: dto.clientDisplayName,
        industry: dto.industry,
        challenge: dto.challenge,
        solution: dto.solution,
        results: dto.results ? JSON.parse(JSON.stringify(dto.results)) : null,
        durationLabel: dto.durationLabel,
        featuredImageUrl: dto.featuredImageUrl,
        status: dto.status || 'draft',
        sortOrder: dto.sortOrder || 0,
      },
    });
  }

  // ==========================================
  // 5. Testimonials
  // ==========================================

  async getPublicTestimonials() {
    return this.prisma.testimonial.findMany({
      where: { status: 'published', deletedAt: null },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        clientName: true,
        clientRole: true,
        organizationName: true,
        avatarUrl: true,
        rating: true,
        quote: true,
        hasVideo: true,
        videoUrl: true,
        createdAt: true,
      },
    });
  }

  async createTestimonial(dto: TestimonialDto) {
    return this.prisma.testimonial.create({
      data: {
        clientName: dto.clientName,
        clientRole: dto.clientRole,
        organizationName: dto.organizationName,
        avatarUrl: dto.avatarUrl,
        rating: dto.rating,
        quote: dto.quote,
        hasVideo: dto.hasVideo || false,
        videoUrl: dto.videoUrl,
        status: dto.status || 'draft',
      },
    });
  }
}
