import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Calendar,
  Sparkles,
  FileText,
  Bell,
  Video,
  MessageSquare,
  Clock,
  History,
} from 'lucide-react';
import Sidebar from '../components/layout/Sidebar';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import { useAuth } from '../contexts/AuthContext';

const studentNavItems = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Mentors', href: '/mentors', icon: Users },
  { label: 'Bookings', href: '/bookings', icon: Calendar },
  { label: 'Messages', href: '/chat', icon: MessageSquare },
  { label: 'Recommendations', href: '/recommendations', icon: Sparkles },
  { label: 'CV Analysis', href: '/cv', icon: FileText },
  { label: 'Notifications', href: '/notifications', icon: Bell },
  { label: 'Video Sessions', href: '/video', icon: Video },
];

const mentorNavItems = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Bookings', href: '/bookings', icon: Calendar },
  { label: 'Messages', href: '/chat', icon: MessageSquare },
  { label: 'Availability', href: '/availability', icon: Clock },
  { label: 'Students', href: '/students', icon: Users },
  { label: 'Notifications', href: '/notifications', icon: Bell },
  { label: 'Video Sessions', href: '/video', icon: Video },
  { label: 'Session History', href: '/session-history', icon: History },
];

export default function MainLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { isStudent, isMentor } = useAuth();
  const location = useLocation();

  const navItems = isStudent ? studentNavItems : isMentor ? mentorNavItems : [];

  return (
    <div>
      <Sidebar
        items={navItems}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        currentPath={location.pathname}
      />

      <div className="lg:pl-64 flex flex-col min-h-screen">
        <Navbar onMenuToggle={() => setSidebarOpen((prev) => !prev)} />

        <main className="flex-1 p-6 bg-gray-50 dark:bg-gray-950">
          <Outlet />
        </main>

        <Footer />
      </div>
    </div>
  );
}
