import React from 'react';
import { Sidebar } from './Sidebar';
import { useAuthStore } from '../store/authStore';
import { Bell, Search } from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
  portal?: string;
  title?: string;
}

export function Layout({ children, portal, title }: LayoutProps) {
  const user = useAuthStore((s) => s.user);

  return (
    <div className="flex h-screen overflow-hidden bg-brits-light">
      <Sidebar portal={portal || user?.portal} />
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <header className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between">
          <div>
            {title && <h1 className="text-lg font-semibold text-gray-900">{title}</h1>}
          </div>
          <div className="flex items-center gap-4">
            <button className="text-gray-500 hover:text-gray-700">
              <Bell size={20} />
            </button>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-brits-green flex items-center justify-center text-white text-sm font-medium">
                {user?.full_name?.[0] || 'U'}
              </div>
              <span className="text-sm text-gray-700 hidden sm:block">{user?.full_name}</span>
            </div>
          </div>
        </header>
        {/* Content */}
        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
