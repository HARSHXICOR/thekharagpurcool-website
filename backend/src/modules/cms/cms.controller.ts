import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  Res,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { CmsService } from './cms.service';
import { MAX_BLOG_IMAGE_BYTES } from './blog-images';
import { ServiceDto } from './dto/service.dto';
import {
  PricingAddonsDto,
  PricingFaqsDto,
  PricingPlanDto,
  ReorderPlansDto,
} from './dto/pricing-plan.dto';
import { BlogPostDto, UpdateBlogPostDto } from './dto/blog-post.dto';
import { CaseStudyDto } from './dto/case-study.dto';
import { TestimonialDto } from './dto/testimonial.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { GetUser } from '../auth/decorators/get-user.decorator';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class CmsController {
  constructor(private readonly cmsService: CmsService) {}

  // ==========================================
  // Public CMS Endpoints
  // ==========================================

  @Public()
  @Get('services')
  async listServices() {
    return this.cmsService.getPublicServices();
  }

  @Public()
  @Get('services/:slug')
  async getService(@Param('slug') slug: string) {
    return this.cmsService.getServiceBySlug(slug);
  }

  /** Plans, add-ons and FAQs for the public /pricing page. */
  @Public()
  @Get('pricing-page')
  getPricingPage() {
    return this.cmsService.getPublicPricingPage();
  }

  @Public()
  @Get('pricing-plans')
  async listPricingPlans() {
    return this.cmsService.getPublicPricingPlans();
  }

  @Public()
  @Get('blog-posts')
  async listBlogPosts(
    @Query('category') category?: string,
    @Query('search') search?: string,
  ) {
    return this.cmsService.getPublicBlogPosts({ category, search });
  }

  @Public()
  @Get('blog-posts/:slug')
  async getBlogPost(@Param('slug') slug: string) {
    return this.cmsService.getBlogPostBySlug(slug);
  }

  @Public()
  @Get('case-studies')
  async listCaseStudies() {
    return this.cmsService.getPublicCaseStudies();
  }

  @Public()
  @Get('case-studies/:slug')
  async getCaseStudy(@Param('slug') slug: string) {
    return this.cmsService.getCaseStudyBySlug(slug);
  }

  @Public()
  @Get('testimonials')
  async listTestimonials() {
    return this.cmsService.getPublicTestimonials();
  }

  // ==========================================
  // Admin CMS Endpoints
  // ==========================================

  @Roles('super_admin', 'admin', 'content_manager')
  @Post('admin/services')
  @HttpCode(HttpStatus.OK)
  async upsertService(@Body() dto: ServiceDto) {
    return this.cmsService.upsertService(dto);
  }

  @Roles('super_admin', 'admin', 'content_manager')
  @Get('admin/pricing')
  getAdminPricing() {
    return this.cmsService.getAdminPricing();
  }

  @Roles('super_admin', 'admin', 'content_manager')
  @Post('admin/pricing-plans')
  @HttpCode(HttpStatus.OK)
  async upsertPricingPlan(@Body() dto: PricingPlanDto) {
    return this.cmsService.upsertPricingPlan(dto);
  }

  @Roles('super_admin', 'admin', 'content_manager')
  @Put('admin/pricing-plans/order')
  reorderPricingPlans(@Body() dto: ReorderPlansDto) {
    return this.cmsService.reorderPricingPlans(dto.ids);
  }

  /** Replaces the plan with the values sent (send the whole plan, including features). */
  @Roles('super_admin', 'admin', 'content_manager')
  @Put('admin/pricing-plans/:id')
  updatePricingPlan(@Param('id', ParseUUIDPipe) id: string, @Body() dto: PricingPlanDto) {
    return this.cmsService.updatePricingPlan(id, dto);
  }

  @Roles('super_admin', 'admin', 'content_manager')
  @Delete('admin/pricing-plans/:id')
  deletePricingPlan(@Param('id', ParseUUIDPipe) id: string) {
    return this.cmsService.deletePricingPlan(id);
  }

  @Roles('super_admin', 'admin', 'content_manager')
  @Put('admin/pricing-addons')
  replacePricingAddons(@Body() dto: PricingAddonsDto) {
    return this.cmsService.replacePricingAddons(dto);
  }

  @Roles('super_admin', 'admin', 'content_manager')
  @Put('admin/pricing-faqs')
  replacePricingFaqs(@Body() dto: PricingFaqsDto) {
    return this.cmsService.replacePricingFaqs(dto);
  }

  // Blog authoring is restricted to admins (super_admin always passes RolesGuard).
  @Roles('admin')
  @Get('admin/blog-posts')
  async listAdminBlogPosts(
    @Query('status') status?: string,
    @Query('search') search?: string,
  ) {
    return this.cmsService.getAdminBlogPosts({ status, search });
  }

  @Roles('admin')
  @Get('admin/blog-posts/:id')
  async getAdminBlogPost(@Param('id', ParseUUIDPipe) id: string) {
    return this.cmsService.getAdminBlogPostById(id);
  }

  @Roles('admin')
  @Post('admin/blog-posts')
  @HttpCode(HttpStatus.CREATED)
  async createBlogPost(
    @Body() dto: BlogPostDto,
    @GetUser('id') authorId: string,
  ) {
    return this.cmsService.createBlogPost(dto, authorId);
  }

  @Roles('admin')
  @Patch('admin/blog-posts/:id')
  async updateBlogPost(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateBlogPostDto,
  ) {
    return this.cmsService.updateBlogPost(id, dto);
  }

  /** Upload a cover image (multipart field "file"). Returns the URL to save as featuredImageUrl. */
  @Roles('admin')
  @Post('admin/blog-images')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_BLOG_IMAGE_BYTES, files: 1 } }))
  uploadBlogImage(
    @UploadedFile() file: { buffer: Buffer; size: number } | undefined,
    @GetUser('id') userId: string,
  ) {
    if (!file) throw new BadRequestException('Choose an image to upload.');
    return this.cmsService.saveBlogImage(file.buffer, userId);
  }

  @Public()
  @Get('blog-images/:id')
  async getBlogImage(
    @Param('id', ParseUUIDPipe) id: string,
    @Res() res: Response,
  ) {
    // Written straight to the response so global JSON interceptors never touch the bytes.
    const image = await this.cmsService.getBlogImage(id);
    const data = Buffer.from(image.data);
    res.writeHead(200, {
      'Content-Type': image.mimeType,
      'Content-Length': data.length,
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'",
    });
    res.end(data);
  }

  @Roles('admin')
  @Post('admin/blog-posts/:id/publish')
  @HttpCode(HttpStatus.OK)
  async publishBlogPost(@Param('id', ParseUUIDPipe) id: string) {
    return this.cmsService.publishBlogPost(id);
  }

  @Roles('admin')
  @Delete('admin/blog-posts/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteBlogPost(@Param('id', ParseUUIDPipe) id: string) {
    await this.cmsService.deleteBlogPost(id);
  }

  @Roles('super_admin', 'admin', 'content_manager')
  @Post('admin/case-studies')
  @HttpCode(HttpStatus.CREATED)
  async createCaseStudy(@Body() dto: CaseStudyDto) {
    return this.cmsService.createCaseStudy(dto);
  }

  @Roles('super_admin', 'admin', 'content_manager')
  @Post('admin/testimonials')
  @HttpCode(HttpStatus.CREATED)
  async createTestimonial(@Body() dto: TestimonialDto) {
    return this.cmsService.createTestimonial(dto);
  }
}
