import type { ReactNode } from 'react';
import { LayoutDashboard, Users, Vote } from 'lucide-react';
import { PortalLayout, type NavItem } from '../../components/PortalLayout';

const STUDENT_NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', to: '/student/dashboard', icon: LayoutDashboard },
  { label: 'Candidates', to: '/student/candidates', icon: Users },
  { label: 'Vote', to: '/student/vote', icon: Vote },
];

interface StudentLayoutProps {
  pageTitle: string;
  children: ReactNode;
}

export function StudentLayout({ pageTitle, children }: StudentLayoutProps) {
  return (
    <PortalLayout
      portalLabel="Student Portal"
      breadcrumbSection="Student"
      pageTitle={pageTitle}
      navItems={STUDENT_NAV_ITEMS}
    >
      {children}
    </PortalLayout>
  );
}
