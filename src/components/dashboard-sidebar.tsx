"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  SidebarHeader,
  SidebarContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarSeparator,
} from "@/components/ui/sidebar";
import {
  LayoutDashboard,
  Calendar,
  Users,
  Trophy,
  BarChart,
  Settings,
  CreditCard,
  Briefcase,
  FileText,
  Ticket,
} from "lucide-react";
import { Logo } from "@/components/logo";

const menuItems = [
  { href: "/dashboard", icon: <LayoutDashboard />, label: "Dashboard" },
  { href: "/dashboard/calendar", icon: <Calendar />, label: "Court Calendar" },
  { href: "/dashboard/bookings", icon: <Ticket />, label: "Bookings" },
  { href: "/dashboard/players", icon: <Users />, label: "Players" },
  { href: "/dashboard/tournaments", icon: <Trophy />, label: "Tournaments" },
  { href: "/dashboard/finance", icon: <CreditCard />, label: "Finances" },
  { href: "/dashboard/reports", icon: <BarChart />, label: "Reports" },
];

const secondaryMenuItems = [
  { href: "/dashboard/settings", icon: <Settings />, label: "Settings" },
];

export function DashboardSidebar() {
  const pathname = usePathname();

  const isActive = (href: string) => {
    return pathname === href || (href !== "/dashboard" && pathname.startsWith(href));
  };

  return (
    <>
      <SidebarHeader>
        <Logo />
      </SidebarHeader>
      <SidebarContent className="p-2">
        <SidebarMenu>
          {menuItems.map((item) => (
            <SidebarMenuItem key={item.href}>
              <Link href={item.href} passHref>
                <SidebarMenuButton
                  isActive={isActive(item.href)}
                  tooltip={item.label}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </SidebarMenuButton>
              </Link>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarContent>
      <SidebarContent className="mt-auto p-2">
        <SidebarMenu>
           {secondaryMenuItems.map((item) => (
            <SidebarMenuItem key={item.href}>
              <Link href={item.href} passHref>
                <SidebarMenuButton
                  isActive={isActive(item.href)}
                  tooltip={item.label}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </SidebarMenuButton>
              </Link>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarContent>
    </>
  );
}
