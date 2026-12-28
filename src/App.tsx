/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_PORTFOLIO } from './data/defaultPortfolio.ts';
import type { NavSection, PortfolioData, WorkItem } from './types/portfolio.ts';
import { Header } from './components/Header.tsx';
import { Footer } from './components/Footer.tsx';
import { HomeView } from './components/HomeView.tsx';
import { AboutView } from './components/AboutView.tsx';
import { ProjectsView } from './components/ProjectsView.tsx';
import { WorkDetailModal, WorksView } from './components/WorksView.tsx';
import { InsightsView } from './components/InsightsView.tsx';
import { AdminView } from './components/AdminView.tsx';

interface RouteState {
  section: NavSection;
  projectSlug: string | null;
  insightId: string | null;
}

const SECTION_PATH: Record<NavSection, string> = {
  home: '/',
  about: '/about',
  projects: '/projects',
  works: '/works',
  insights: '/insights',
  admin: '/admin'
};

const SECTION_TITLE: Record<NavSection, string> = {
  home: 'Viral & Content Marketer Portfolio',
  about: 'About',
  projects: 'Projects',
  works: 'Works Archive',
  insights: 'Insights',
  admin: 'Admin Console'
};

function parseRoute(pathname: string): RouteState {
  const cleaned = pathname.replace(/\/+$/, '') || '/';
  if (cleaned === '/') {
    return { section: 'home', projectSlug: null, insightId: null };
  }
  if (cleaned === '/about') {
    return { section: 'about', projectSlug: null, insightId: null };
  }
  if (cleaned === '/projects') {
    return { section: 'projects', projectSlug: null, insightId: null };
  }
  if (cleaned.startsWith('/projects/')) {
    const slug = decodeURIComponent(cleaned.slice('/projects/'.length));
    return { section: 'projects', projectSlug: slug || null, insightId: null };
  }
  if (cleaned === '/works') {
    return { section: 'works', projectSlug: null, insightId: null };
  }
  if (cleaned === '/insights') {
    return { section: 'insights', projectSlug: null, insightId: null };
  }
  if (cleaned.startsWith('/insights/')) {
    const id = decodeURIComponent(cleaned.slice('/insights/'.length));
    return { section: 'insights', projectSlug: null, insightId: id || null };
  }
  if (cleaned === '/admin') {
    return { section: 'admin', projectSlug: null, insightId: null };
  }
  return { section: 'home', projectSlug: null, insightId: null };
}

function buildPath(route: RouteState): string {
  if (route.section === 'projects' && route.projectSlug) {
    return `/projects/${encodeURIComponent(route.projectSlug)}`;
  }
  if (route.section === 'insights' && route.insightId) {
    return `/insights/${encodeURIComponent(route.insightId)}`;
  }
  return SECTION_PATH[route.section];
}

export default function App() {
  const [data, setData] = useState<PortfolioData>(DEFAULT_PORTFOLIO);
  const [isLoading, setIsLoading] = useState(true);
  const [route, setRoute] = useState<RouteState>(() => parseRoute(window.location.pathname));
  const [selectedWork, setSelectedWork] = useState<WorkItem | null>(null);
  // Session token is held strictly in memory (never written to localStorage/sessionStorage).
  const [adminToken, setAdminToken] = useState<string | null>(null);

  const applyRoute = useCallback((next: RouteState, replace = false) => {
    setRoute(next);
    const nextPath = buildPath(next);
    if (window.location.pathname !== nextPath) {
      if (replace) {
        window.history.replaceState(null, '', nextPath);
      } else {
        window.history.pushState(null, '', nextPath);
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      setRoute(parseRoute(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    const brand = data.profile.brandName || "IT's ME";
    if (route.section === 'projects' && route.projectSlug) {
      const proj = data.projects.find((p) => p.slug === route.projectSlug);
      document.title = proj ? `${proj.name} — ${brand}` : `Projects — ${brand}`;
    } else if (route.section === 'insights' && route.insightId) {
      const ins = data.insights.find((i) => i.id === route.insightId);
      document.title = ins ? `${ins.title} — ${brand}` : `Insights — ${brand}`;
    } else if (route.section === 'home') {
      document.title = `${brand} — ${SECTION_TITLE.home}`;
    } else {
      document.title = `${SECTION_TITLE[route.section]} — ${brand}`;
    }
  }, [route, data]);

  useEffect(() => {
    let active = true;
    fetch('/api/portfolio')
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: PortfolioData | null) => {
        if (active && payload && payload.profile && Array.isArray(payload.projects)) {
          setData(payload);
        }
      })
      .catch(() => {
        // Fallback smoothly to bundled default data if backend is briefly unavailable.
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && selectedWork) {
        setSelectedWork(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedWork]);

  const navigate = useCallback(
    (section: NavSection) => {
      applyRoute({ section, projectSlug: null, insightId: null });
    },
    [applyRoute]
  );

  const handleOpenProject = useCallback(
    (slug: string | null) => {
      applyRoute({ section: 'projects', projectSlug: slug, insightId: null });
    },
    [applyRoute]
  );

  const handleOpenInsight = useCallback(
    (id: string | null) => {
      applyRoute({ section: 'insights', projectSlug: null, insightId: id });
    },
    [applyRoute]
  );

  const handleLogout = async () => {
    const tokenToRevoke = adminToken;
    setAdminToken(null);
    if (tokenToRevoke) {
      try {
        await fetch('/api/admin/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${tokenToRevoke}` }
        });
      } catch {
        // Ignore network errors during sign-out cleanup.
      }
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9FC] text-[#211A2C]">
      <Header
        brandName={data.profile.brandName}
        activeSection={route.section}
        isAdminAuthenticated={Boolean(adminToken)}
        onNavigate={navigate}
      />

      <main className="flex-1">
        {isLoading ? (
          <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-24">
            <div className="space-y-6 animate-pulse">
              <div className="h-4 w-32 bg-[#E2DCEB]" />
              <div className="h-12 w-2/3 bg-[#E2DCEB]" />
              <div className="h-64 w-full bg-[#F2EFF7]" />
            </div>
          </div>
        ) : route.section === 'home' ? (
          <HomeView
            data={data}
            onNavigate={navigate}
            onOpenProject={(slug) => handleOpenProject(slug)}
            onOpenWork={setSelectedWork}
            onOpenInsight={(id) => handleOpenInsight(id)}
          />
        ) : route.section === 'about' ? (
          <AboutView profile={data.profile} />
        ) : route.section === 'projects' ? (
          <ProjectsView
            projects={data.projects}
            works={data.works}
            selectedSlug={route.projectSlug}
            onSelectSlug={handleOpenProject}
            onOpenWork={setSelectedWork}
          />
        ) : route.section === 'works' ? (
          <WorksView works={data.works} onOpenWork={setSelectedWork} />
        ) : route.section === 'insights' ? (
          <InsightsView
            insights={data.insights}
            selectedId={route.insightId}
            onSelectId={handleOpenInsight}
          />
        ) : (
          <AdminView
            data={data}
            token={adminToken}
            onLoginSuccess={setAdminToken}
            onLogout={handleLogout}
            onDataUpdated={setData}
          />
        )}
      </main>

      <Footer
        brandName={data.profile.brandName}
        conceptStatement={data.profile.conceptStatement}
        updatedAt={data.updatedAt}
        onNavigate={navigate}
      />

      <WorkDetailModal work={selectedWork} onClose={() => setSelectedWork(null)} />
    </div>
  );
}
