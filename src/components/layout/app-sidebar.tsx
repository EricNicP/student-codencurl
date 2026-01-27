"use client";

import {
  Sidebar,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from '@/components/ui/sidebar';
import { BookUser, FilePlus2, LayoutDashboard, User, GraduationCap, ClipboardCheck, ListChecks, CalendarDays, Briefcase, BrainCircuit, Timer, ShieldCheck, ClipboardList } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLanguage } from '@/contexts/LanguageContext';

const menuItems = [
  { href: '/dashboard', label: 'dashboard', icon: LayoutDashboard },
  { href: '/gpa', label: 'gpa', icon: GraduationCap },
  { href: '/attendance', label: 'attendance', icon: ClipboardCheck },
  { href: '/events', label: 'upcoming_events', icon: CalendarDays },
  { href: '/activities', label: 'my_activities', icon: ListChecks },
  { href: '/submit-activity', label: 'submit_activity', icon: FilePlus2 },
  { href: '/exams', label: 'exams', icon: Timer },
  { href: '/portfolio', label: 'portfolio', icon: ClipboardList },
  { href: '/career', label: 'career_advisor', icon: Briefcase },
  { href: '/coach', label: 'ai_academic_coach', icon: BrainCircuit },
  { href: '/resume-score', label: 'resume_impact_score', icon: ShieldCheck },
  { href: '/profile', label: 'profile', icon: User },
];

export function AppSidebar() {
  const pathname = usePathname();
  const { t } = useLanguage();

  return (
    <Sidebar>
      <SidebarHeader>
        <Link href="/dashboard" className="flex items-center justify-center bg-yellow-300 border-2 border-black rounded-md px-3 py-1 text-black">
            <BookUser className="h-6 w-6" />
            <span className="ml-2 text-xl font-bold font-headline">{t('achievo')}</span>
        </Link>
      </SidebarHeader>
      <SidebarMenu className="p-2">
        {menuItems.map((item, index) => {
          if (item.type === 'divider') {
            return <SidebarMenuItem key={`divider-${index}`} className="my-1" />;
          }
          return (
          <SidebarMenuItem key={item.href}>
            <SidebarMenuButton
              asChild
              isActive={pathname.startsWith(item.href!) && (item.href !== '/dashboard' || pathname === '/dashboard')}
              tooltip={{ children: t(item.label!), side: 'right' }}
            >
              <Link href={item.href!}>
                <item.icon />
                <span>{t(item.label!)}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
          )
        })}
      </SidebarMenu>
    </Sidebar>
  );
}
