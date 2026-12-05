import { About } from "../pages/About";
import { getInstagramStats } from "@/lib/content";

export default async function Page() {
  const stats = await getInstagramStats();
  return <About stats={stats} />;
}
