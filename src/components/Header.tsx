import { useState } from 'react';
import type { MouseEvent } from 'react';
import { Lock, Menu, X } from 'lucide-react';
import type { NavSection } from '../types/portfolio.ts';

interface HeaderProps {
  brandName: string;
  activeSection: NavSection;
  isAdminAuthenticated: boolean;
  onNavigate: (section: NavSection) => void;
}

const NAV_ITEMS: { id: NavSection; label: string; path: string }[] = [
  { id: 'home', label: 'Home', path: '/' },
  { id: 'about', label: 'About', path: '/about' },
  { id: 'projects', label: 'Projects', path: '/projects' },
  { id: 'works', label: 'Works', path: '/works' },
  { id: 'insights', label: 'Insights', path: '/insights' }
];

export function Header({ brandName, activeSection, isAdminAuthenticated, onNavigate }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLinkClick = (e: MouseEvent<HTMLAnchorElement>, section: NavSection) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    onNavigate(section);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAF9FC]/95 backdrop-blur-sm border-b border-[#DDD6E8]">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="/"
          onClick={(e) => handleLinkClick(e, 'home')}
          className="font-display text-2xl sm:text-[26px] font-bold tracking-tight text-[#211A2C] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5B3E8E]"
        >
          {brandName}
        </a>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7 text-sm">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={item.path}
                aria-current={isActive ? 'page' : undefined}
                onClick={(e) => handleLinkClick(e, item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5B3E8E] ${
                  isActive
                    ? 'text-[#211A2C] font-semibold'
                    : 'text-[#574E66] hover:text-[#211A2C] font-medium'
                }`}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={`block h-px bg-[#5B3E8E] mt-0.5 transition-opacity duration-150 ${
                    isActive ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              </a>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action (Admin) */}
        <div className="flex items-center gap-3 shrink-0">
          <a
            href="/admin"
            aria-current={activeSection === 'admin' ? 'page' : undefined}
            onClick={(e) => handleLinkClick(e, 'admin')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5B3E8E] ${
              activeSection === 'admin'
                ? 'bg-[#211A2C] text-[#FAF9FC] border-[#211A2C]'
                : isAdminAuthenticated
                ? 'bg-[#5B3E8E] text-[#FAF9FC] border-[#5B3E8E] hover:bg-[#462D72]'
                : 'bg-transparent text-[#211A2C] border-[#DDD6E8] hover:border-[#211A2C]'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>{isAdminAuthenticated ? 'Admin · Editing' : 'Admin'}</span>
          </a>

          <button
            type="button"
            aria-label={mobileOpen ? '메뉴 닫기' : '메뉴 열기'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 text-[#211A2C] border border-[#DDD6E8] cursor-pointer"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[#DDD6E8] bg-[#FAF9FC] px-5 py-4 flex flex-col gap-1"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={item.path}
                aria-current={isActive ? 'page' : undefined}
                onClick={(e) => handleLinkClick(e, item.id)}
                className={`text-left py-3 px-2 text-sm border-b border-[#ECE7F3] last:border-b-0 ${
                  isActive ? 'text-[#211A2C] font-semibold' : 'text-[#574E66]'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>
      )}
    </header>
  );
}
