"use client";

import {
  Sidebar,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from '@/components/ui/sidebar';
import { BookUser, FilePlus2, LayoutDashboard, User, GraduationCap, ClipboardCheck, ListChecks, CalendarDays } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const menuItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/gpa', label: 'GPA', icon: GraduationCap },
  { href: '/attendance', label: 'Attendance', icon: ClipboardCheck },
  { href: '/events', label: 'Upcoming Events', icon: CalendarDays },
  { href: '/activities', label: 'My Activities', icon: ListChecks },
  { href: '/submit-activity', label: 'Submit Activity', icon: FilePlus2 },
  { href: '/profile', label: 'Profile', icon: User },
];

export function AppSidebar() {
  const pathname = usePathname();

  return (
    <Sidebar>
      <SidebarHeader>
        <div className="flex items-center gap-2 p-2">
            <div className="p-2 border rounded-lg bg-primary/10 text-primary">
                <BookUser className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold font-headline">Achievo</h1>
        </div>
      </SidebarHeader>
      <SidebarMenu>
        {menuItems.map((item) => (
          <SidebarMenuItem key={item.href}>
            <SidebarMenuButton
              asChild
              isActive={pathname.startsWith(item.href) && (item.href !== '/dashboard' || pathname === '/dashboard')}
              tooltip={{ children: item.label, side: 'right' }}
            >
              <Link href={item.href}>
                <item.icon />
                <span>{item.label}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </Sidebar>
  );
}
