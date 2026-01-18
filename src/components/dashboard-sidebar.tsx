"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  SidebarHeader,
  SidebarContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from "@/components/ui/sidebar";
import {
  LayoutGrid,
  Calendar,
  Users,
  Trophy,
  Settings,
  CreditCard,
} from "lucide-react";
import { Logo } from "@/components/logo";

const menuItems = [
  { href: "/dashboard", icon: <LayoutGrid />, label: "Panel Control" },
  { href: "/dashboard/calendar", icon: <Calendar />, label: "Canchas" },
  { href: "/dashboard/players", icon: <Users />, label: "Jugadores" },
  { href: "/dashboard/tournaments", icon: <Trophy />, label: "Torneos" },
  { href: "/dashboard/finance", icon: <CreditCard />, label: "Finanzas" },
];

const secondaryMenuItems = [
  { href: "/dashboard/settings", icon: <Settings />, label: "Configuración" },
];

export function DashboardSidebar() {
  const pathname = usePathname();

  const isActive = (href: string) => {
    return pathname === href || (href !== "/dashboard" && pathname.startsWith(href));
  };

  return (
    <>
      <SidebarHeader className="p-4">
        <div className="flex flex-col gap-1">
            <Logo />
            <p className="text-xs text-muted-foreground hidden md:block group-data-[collapsible=icon]/sidebar:hidden">
              Panel de Administrador
            </p>
        </div>
      </SidebarHeader>
      <SidebarContent className="p-2">
        <SidebarMenu>
          {menuItems.map((item) => (
            <SidebarMenuItem key={item.href}>
              <Link href={item.href} passHref>
                <SidebarMenuButton
                  isActive={isActive(item.href)}
                  tooltip={item.label}
                  className="h-10 justify-start"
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
                  className="h-10 justify-start"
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
