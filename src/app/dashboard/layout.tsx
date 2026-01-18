import type { ReactNode } from "react";
import {
  SidebarProvider,
  Sidebar,
  SidebarInset,
} from "@/components/ui/sidebar";
import { DashboardSidebar } from "@/components/dashboard-sidebar";
import { DashboardHeader } from "@/components/dashboard-header";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <SidebarProvider defaultOpen>
      <div className="flex min-h-screen">
        <Sidebar>
          <DashboardSidebar />
        </Sidebar>
        <SidebarInset>
          {/* <DashboardHeader /> */}
          <main className="flex-1 p-4 sm:p-6 lg:p-8 bg-secondary/40">{children}</main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
