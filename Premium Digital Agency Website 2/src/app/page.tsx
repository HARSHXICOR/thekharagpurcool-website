import {
  getInstagramStats,
  getPublicCaseStudies,
  getPublicServices,
  getPublicTestimonials,
} from "@/lib/content";
import { Home } from "./pages/Home";

export default async function Page() {
  const [services, caseStudies, testimonials, instagramStats] = await Promise.all([
    getPublicServices(),
    getPublicCaseStudies(),
    getPublicTestimonials(),
    getInstagramStats(),
  ]);

  return (
    <Home
      services={services}
      caseStudies={caseStudies}
      testimonials={testimonials}
      instagramStats={instagramStats}
    />
  );
}
