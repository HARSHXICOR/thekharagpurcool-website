import { getPricingPage } from "@/lib/content";
import { Pricing } from "../pages/Pricing";

export default async function Page() {
  const { plans, addons, faqs } = await getPricingPage();

  return <Pricing plans={plans} addons={addons} faqs={faqs} />;
}
