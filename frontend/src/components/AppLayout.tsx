import { ReactNode } from "react";
import AppSidebar from "./AppSidebar";
import { useSidebar } from "@/context/SidebarContext";

export default function AppLayout({ children }: { children: ReactNode }) {
  const { collapsed } = useSidebar();

  return (
    <div className="min-h-screen bg-background grid-pattern">
      <AppSidebar />
      <main
        className={`transition-all duration-300 p-4 md:p-6 pt-20 md:pt-6 min-h-screen ${collapsed ? 'md:ml-[72px]' : 'md:ml-[240px]'}`}
      >
        {children}
      </main>
    </div>
  );
}
