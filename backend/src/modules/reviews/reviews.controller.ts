import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { GetUser } from '../auth/decorators/get-user.decorator';
import {
  ListReviewsQueryDto,
  ModerateReviewDto,
  SubmitReviewDto,
} from './dto/review.dto';
import { ReviewsService } from './reviews.service';

/**
 * Clients review the agency; admins approve before a review is shown publicly.
 * Approved reviews are published testimonials, so GET /testimonials already lists them.
 */
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class ReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  @Roles('client_user')
  @Get('reviews/me')
  async getOwn(@GetUser('id') userId: string) {
    return { review: await this.reviews.getOwnReview(userId) };
  }

  @Roles('client_user')
  @Put('reviews/me')
  async submit(@GetUser('id') userId: string, @Body() dto: SubmitReviewDto) {
    return { review: await this.reviews.submitOwnReview(userId, dto) };
  }

  @Roles('client_user')
  @Delete('reviews/me')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteOwn(@GetUser('id') userId: string) {
    await this.reviews.deleteOwnReview(userId);
  }

  @Roles('admin')
  @Get('admin/reviews')
  async list(@Query() query: ListReviewsQueryDto) {
    return this.reviews.listForAdmin(query.status);
  }

  @Roles('admin')
  @Patch('admin/reviews/:id')
  async moderate(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ModerateReviewDto,
  ) {
    return { review: await this.reviews.moderate(id, dto.status) };
  }
}
