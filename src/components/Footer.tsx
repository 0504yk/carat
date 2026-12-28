import type { MouseEvent } from 'react';
import type { NavSection } from '../types/portfolio.ts';

interface FooterProps {
  brandName: string;
  conceptStatement: string;
  updatedAt: string;
  onNavigate: (section: NavSection) => void;
}

const FOOTER_LINKS: { id: NavSection; label: string; path: string }[] = [
  { id: 'home', label: 'Home', path: '/' },
  { id: 'about', label: 'About', path: '/about' },
  { id: 'projects', label: 'Projects', path: '/projects' },
  { id: 'works', label: 'Works', path: '/works' },
  { id: 'insights', label: 'Insights', path: '/insights' },
  { id: 'admin', label: 'Admin', path: '/admin' }
];

export function Footer({ brandName, conceptStatement, updatedAt, onNavigate }: FooterProps) {
  const handleLinkClick = (e: MouseEvent<HTMLAnchorElement>, section: NavSection) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    onNavigate(section);
  };

  return (
    <footer className="border-t border-[#DDD6E8] bg-[#F2EFF7]/60 mt-20">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-12 flex flex-col md:flex-row md:items-end justify-between gap-8">
        <div className="space-y-2.5 max-w-md">
          <p className="font-display text-2xl font-bold text-[#211A2C] tracking-tight">{brandName}</p>
          <p className="text-sm text-[#574E66] leading-relaxed">{conceptStatement}</p>
        </div>

        <div className="flex flex-col md:items-end gap-4">
          <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#574E66]">
            {FOOTER_LINKS.map((link) => (
              <a
                key={link.id}
                href={link.path}
                onClick={(e) => handleLinkClick(e, link.id)}
                className="hover:text-[#211A2C] cursor-pointer"
              >
                {link.label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-3 text-[11px] font-mono-tabular text-[#726882]">
            <span>© 2026 {brandName}</span>
            <span aria-hidden="true">·</span>
            <span>Updated {updatedAt}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
