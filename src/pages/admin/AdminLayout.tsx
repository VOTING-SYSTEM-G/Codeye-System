import type { ReactNode } from 'react';
import { BarChart3, LayoutDashboard, UserCheck, Users } from 'lucide-react';
import { PortalLayout, type NavItem } from '../../components/PortalLayout';

const ADMIN_NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Manage Students', to: '/admin/students', icon: Users },
  { label: 'Manage Candidates', to: '/admin/candidates', icon: UserCheck },
  { label: 'Votes & Elections', to: '/admin/votes', icon: BarChart3 },
];

interface AdminLayoutProps {
  pageTitle: string;
  children: ReactNode;
}

export function AdminLayout({ pageTitle, children }: AdminLayoutProps) {
  return (
    <PortalLayout
      portalLabel="Admin Portal"
      breadcrumbSection="Admin"
      pageTitle={pageTitle}
      navItems={ADMIN_NAV_ITEMS}
    >
      {children}
    </PortalLayout>
  );
}
