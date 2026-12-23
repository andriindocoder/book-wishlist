import type { Metadata } from "next";
import { AdministratorClient } from "@/components/AdministratorClient";
import { isAdminAuthenticated } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Administrator — PustakaHQ",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdministratorPage() {
  const authenticated = await isAdminAuthenticated();
  return <AdministratorClient initialAuthenticated={authenticated} />;
}
