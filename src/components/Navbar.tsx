import { useState, useEffect } from 'react';
import { Menu, X } from 'lucide-react';

interface NavbarProps {
  activeSection: string;
}

const GUEST_PREVIEW_URL = 'https://uarefake.space/guest-preview?source=uarefake.com';
const WORKSPACE_URL = 'https://uarefake.space/workspace';

const NAV_LINKS = [
  { label: 'Home', href: '#home' },
  { label: 'About SOLVEX', href: '#about' },
  { label: 'The Technology', href: '#technology' },
  { label: 'Capabilities', href: '#capabilities' },
  { label: 'Partners', href: '#partners' },
  { label: 'Government', href: '#procurement' },
  { label: 'Nonprofits', href: '#nonprofits' },
  { label: 'Contact', href: '#contact' },
] as const;

export function Navbar({ activeSection }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleLinkClick = () => {
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#050608]/88 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-6 xl:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#home"
          onClick={handleLinkClick}
          className="font-display text-lg font-bold tracking-[0.18em] text-white whitespace-nowrap shrink-0 transition-colors hover:text-cyan-300"
          aria-label="SOLVEX Home"
        >
          SOLVEX
        </a>

        {/* Zone 2: Clean Single-Line Primary Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-4 text-sm font-medium text-slate-300 xl:gap-5"
        >
          {NAV_LINKS.map((link) => {
            const isActive = activeSection === link.href.slice(1);
            return (
              <a
                key={link.href}
                href={link.href}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors duration-150 ${
                  isActive ? 'text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                {link.label}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 -bottom-px h-px transition-opacity duration-150 ${
                    isActive ? 'bg-cyan-400 opacity-100' : 'bg-white/40 opacity-0'
                  }`}
                />
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Marketplace CTA (Desktop) & Mobile Menu Button */}
        <div className="flex items-center gap-2 shrink-0">
          <a
            href={GUEST_PREVIEW_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden xl:inline-flex items-center justify-center rounded-md border border-cyan-400/40 bg-cyan-950/50 px-4 py-2 text-sm font-semibold text-cyan-200 whitespace-nowrap shrink-0 transition-colors duration-150 hover:border-cyan-300 hover:bg-cyan-900/60"
          >
            Enter a Problem
          </a>
          <a
            href={GUEST_PREVIEW_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden lg:inline-flex items-center justify-center rounded-md bg-cyan-600 px-4 py-2 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-cyan-500"
          >
            Enter as Guest
          </a>
          <a
            href={WORKSPACE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden 2xl:inline-flex items-center justify-center rounded-md border border-white/20 bg-[#0A0E16]/85 px-4 py-2 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:border-cyan-400/50 hover:bg-[#0F1521]"
          >
            Customer Workspace
          </a>
          <a
            href="#marketplace"
            onClick={handleLinkClick}
            className="hidden sm:inline-flex items-center justify-center rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-blue-500"
          >
            Marketplace
          </a>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation-panel"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-white/15 bg-white/5 text-slate-100 transition-colors hover:bg-white/10 lg:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile & Tablet Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          id="mobile-navigation-panel"
          className="border-t border-white/10 bg-[#080A0F] px-4 py-5 sm:px-6 lg:hidden"
        >
          <nav aria-label="Mobile navigation" className="flex flex-col space-y-1">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={handleLinkClick}
                className="flex min-h-[44px] items-center rounded-md px-3 text-base font-medium text-slate-200 transition-colors hover:bg-white/5 hover:text-white"
              >
                {link.label}
              </a>
            ))}
            <a
              href={GUEST_PREVIEW_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleLinkClick}
              className="mt-3 flex min-h-[44px] items-center justify-center rounded-md border border-cyan-400/40 bg-cyan-950/50 px-4 py-2.5 text-sm font-semibold text-cyan-200 transition-colors hover:bg-cyan-900/60"
            >
              Enter a Problem
            </a>
            <a
              href={GUEST_PREVIEW_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleLinkClick}
              className="flex min-h-[44px] items-center justify-center rounded-md bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-cyan-500"
            >
              Enter as Guest
            </a>
            <a
              href={WORKSPACE_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleLinkClick}
              className="flex min-h-[44px] items-center justify-center rounded-md border border-white/20 bg-[#0A0E16]/85 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:border-cyan-400/50 hover:bg-[#0F1521]"
            >
              Customer Workspace
            </a>
            <a
              href="#marketplace"
              onClick={handleLinkClick}
              className="mt-3 flex min-h-[44px] items-center justify-center rounded-md bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500"
            >
              Marketplace
            </a>
          </nav>
        </div>
      )}
    </header>
  );
}
