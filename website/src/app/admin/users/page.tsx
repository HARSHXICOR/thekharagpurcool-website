import type { Metadata } from "next";
import { AdminUsers } from "../../pages/AdminUsers";

export const metadata: Metadata = { title: "Team & users | The Kharagpur Wala", robots: { index: false } };

export default function Page() {
  return <AdminUsers />;
}
