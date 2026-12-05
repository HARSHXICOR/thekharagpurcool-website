import { Transform } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

/** A client's own review of the agency. */
export class SubmitReviewDto {
  @IsInt()
  @Min(1)
  @Max(5)
  rating: number;

  @Transform(trim)
  @IsString()
  @MinLength(10, { message: 'Please write at least 10 characters.' })
  @MaxLength(1000)
  comment: string;

  /** Shown under the name, e.g. "Owner, Cafe Mocha". Defaults to "Client". */
  @Transform(trim)
  @IsOptional()
  @IsString()
  @MaxLength(120)
  clientRole?: string;
}

export const REVIEW_STATUSES = ['pending', 'published', 'rejected'] as const;
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];

export class ModerateReviewDto {
  @IsIn(['published', 'rejected'])
  status: 'published' | 'rejected';
}

export class ListReviewsQueryDto {
  @IsOptional()
  @IsIn(REVIEW_STATUSES)
  status?: ReviewStatus;
}
