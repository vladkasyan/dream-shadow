import type { Metadata } from "next";
import { LandingGate } from "@/components/landing/LandingGate";

const TITLE = "Dream Shadow — Голосовий щоденник снів";
const DESCRIPTION =
  "Надиктуй сон голосом, поки пам’ятаєш, і отримай структурований розбір символів, архетипів та питань за 15 секунд. Локальний архів у браузері.";

export const metadata: Metadata = {
  metadataBase: new URL("https://dream-shadow.vercel.app"),
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: "website",
    locale: "uk_UA",
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
  },
};

export default function RootLandingPage() {
  return <LandingGate />;
}
