import { PartialType } from '@nestjs/swagger';
import {
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';

const UPLOADED_IMAGE_PATH =
  /^\/api\/blog-images\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export const BLOG_POST_STATUSES = ['draft', 'published', 'archived'] as const;
export type BlogPostStatus = (typeof BLOG_POST_STATUSES)[number];

export class BlogPostDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message:
      'slug may only contain lowercase letters, numbers and single hyphens.',
  })
  slug: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(220)
  title: string;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  excerpt?: string;

  // Stored as JSON, e.g. { format: 'markdown', body: '...' }
  @IsObject()
  content: Record<string, unknown>;

  /** A full https/http URL, or the path of an image uploaded from the editor. */
  @ValidateIf((o: BlogPostDto) => !UPLOADED_IMAGE_PATH.test(o.featuredImageUrl ?? ''))
  @IsUrl({ protocols: ['https', 'http'], require_protocol: true })
  @IsOptional()
  featuredImageUrl?: string;

  @IsString()
  @IsOptional()
  @MaxLength(60)
  category?: string;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  tags?: string[];

  @IsIn(BLOG_POST_STATUSES)
  @IsOptional()
  status?: BlogPostStatus;

  @IsString()
  @IsOptional()
  @MaxLength(220)
  seoTitle?: string;

  @IsString()
  @IsOptional()
  @MaxLength(320)
  seoDescription?: string;

  @IsInt()
  @Min(0)
  @IsOptional()
  readTimeMinutes?: number;
}

export class UpdateBlogPostDto extends PartialType(BlogPostDto) {}
