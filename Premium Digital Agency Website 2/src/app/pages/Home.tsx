"use client";

import {
  InstagramStats,
  PublicCaseStudy,
  PublicService,
  PublicTestimonial,
} from "@/lib/content";
import { HeroSection } from "../components/home/HeroSection";
import { BrandShowcase } from "../components/home/BrandShowcase";
import { StatsSection } from "../components/home/StatsSection";
import { ServicesGrid } from "../components/home/ServicesGrid";
import { CaseStudyCarousel } from "../components/home/CaseStudyCarousel";
import { TestimonialsSection } from "../components/home/TestimonialsSection";
import { CTASection } from "../components/home/CTASection";

type HomeProps = {
  services: PublicService[];
  caseStudies: PublicCaseStudy[];
  testimonials: PublicTestimonial[];
  instagramStats: InstagramStats | null;
};

export function Home({ services, caseStudies, testimonials, instagramStats }: HomeProps) {
  return (
    <div className="overflow-hidden">
      <HeroSection stats={instagramStats} />
      <BrandShowcase />
      <StatsSection stats={instagramStats} />
      <ServicesGrid services={services} />
      <CaseStudyCarousel caseStudies={caseStudies} />
      <TestimonialsSection testimonials={testimonials} stats={instagramStats} />
      <CTASection />
    </div>
  );
}
