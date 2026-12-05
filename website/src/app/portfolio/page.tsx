import { Portfolio } from "../pages/Portfolio";
import { getPortfolioFeed } from "@/lib/content";

export default async function Page() {
  const feed = await getPortfolioFeed();
  return <Portfolio feed={feed} />;
}
