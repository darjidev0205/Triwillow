import { PublicNavbar } from "@/components/layout/public-navbar";
import { PublicFooter } from "@/components/layout/public-footer";
import { GlobalBackgroundVideo } from "@/components/public/global-background-video";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-screen flex-col bg-[#0B0E14] text-white">
      {/* Single continuous global background1.mp4 behind the entire public website */}
      <GlobalBackgroundVideo />

      <div className="relative z-10 flex min-h-screen flex-col bg-transparent">
        <PublicNavbar />
        <main className="flex-1 bg-transparent">{children}</main>
        <PublicFooter />
      </div>
    </div>
  );
}
