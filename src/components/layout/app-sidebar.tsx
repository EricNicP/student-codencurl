
"use client";

import {
  Sidebar,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from '@/components/ui/sidebar';
import { BookUser, FilePlus2, LayoutDashboard, User, GraduationCap, ClipboardCheck, ListChecks, CalendarDays, Briefcase, BrainCircuit, Timer, ShieldCheck, Bot, ClipboardList } from 'lucide-react';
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
  { type: 'divider' },
  { href: '/chatbot', label: 'chatbot', icon: Bot },
  { href: '/career', label: 'career_advisor', icon: Briefcase },
  { href: '/coach', label: 'ai_academic_coach', icon: BrainCircuit },
  { href: '/resume-score', label: 'resume_impact_score', icon: ShieldCheck },
  { type: 'divider' },
  { href: '/profile', label: 'profile', icon: User },
];

export function AppSidebar() {
  const pathname = usePathname();
  const { t } = useLanguage();

  return (
    <Sidebar>
      <SidebarHeader>
        <div className="flex items-center gap-2 p-2">
            <div className="p-2 border rounded-lg bg-primary/10 text-primary">
                <BookUser className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold font-headline">{t('achievo')}</h1>
        </div>
      </SidebarHeader>
      <SidebarMenu>
        {menuItems.map((item, index) => {
          if (item.type === 'divider') {
            return <SidebarMenuItem key={`divider-${index}`} className="my-2 border-t border-sidebar-border" />;
          }
          return (
          <SidebarMenuItem key={item.href} className="border-b border-sidebar-border last:border-b-0">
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
