import { useEffect, useState } from 'react';
import { OpticalTunnelBackground } from './components/OpticalTunnelBackground';
import { InfiniteSpaceVisual } from './components/InfiniteSpaceVisual';
import { SingularitySection } from './components/SingularitySection';
import { PhilosophySection } from './components/PhilosophySection';
import { ArchitectureSection } from './components/ArchitectureSection';
import { Footer } from './components/Footer';
import { LegalDocumentType, LegalModal } from './components/LegalModal';
import { SolvexHolographicGuide } from './components/SolvexHolographicGuide';
import type { WalkthroughSectionId } from './hologram/daisyAdapter';
import { CAPABILITIES } from './data/solvexContent';

const BANNER_URL =
  '/assets/aistudio/b76e5450b10b4a660cc24104cbb2288191e3f567563ad3f15d9edc53a1f29d7a_6be7a444.png';

const SECTION_IDS = [
  'home',
  'singularity',
  'about',
  'philosophy',
  'technology',
  'capabilities',
  'marketplace',
] as const;

export default function App() {
  const [activeSection, setActiveSection] = useState<string>('home');
  const [legalDoc, setLegalDoc] = useState<LegalDocumentType>(null);
  const [isPortalTransitioning, setIsPortalTransitioning] = useState(false);

  useEffect(() => {
    const observers: IntersectionObserver[] = [];

    SECTION_IDS.forEach((id) => {
      const element = document.getElementById(id);
      if (!element) return;

      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              setActiveSection(id);
            }
          });
        },
        { rootMargin: '-30% 0px -55% 0px', threshold: 0.05 }
      );

      observer.observe(element);
      observers.push(observer);
    });

    return () => {
      observers.forEach((observer) => observer.disconnect());
    };
  }, []);

  useEffect(() => {
    if (!isPortalTransitioning) return;
    const redirectTimer = window.setTimeout(() => {
      window.location.assign('https://uarefake.space/');
    }, 2800);
    return () => window.clearTimeout(redirectTimer);
  }, [isPortalTransitioning]);

  return (
    <div className="relative isolate min-h-screen bg-transparent text-[#F1F5F9]">
      {/* Repeating Scroll-Driven Optical-Illusion Tunnel Background */}
      <OpticalTunnelBackground />

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-blue-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      <main id="main-content" className="relative z-10">
        {/* HERO SECTION */}
        <section
          id="home"
          aria-labelledby="hero-heading"
          className="relative flex min-h-[calc(92svh-4rem)] items-center"
        >
          <div className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
            <div className="grid items-center gap-12 lg:grid-cols-12">
              {/* Hero Left: Translucent obsidian framing panel for crisp readability */}
              <div
                data-daisy-target="hero-panel"
                className="rounded-2xl border border-white/12 bg-[#050608]/76 p-6 backdrop-blur-md sm:p-9 lg:col-span-7"
              >
                <p className="font-mono text-xs font-medium tracking-[0.22em] text-cyan-400">
                  SOLVEX · THE INFINITE SPACE SOLUTION ENGINE
                </p>

                <h1
                  id="hero-heading"
                  className="mt-5 font-display text-[clamp(2.35rem,4.8vw,4rem)] font-bold leading-[1.05] tracking-tight text-white"
                >
                  PROBLEMS ARE OBSOLETE.
                </h1>

                <p className="mt-4 font-display text-xl font-medium tracking-tight text-slate-200 sm:text-2xl">
                  WHAT HAPPENS WHEN FINITE BECOMES INFINITE?
                </p>

                <p className="mt-6 max-w-2xl text-base leading-7 text-slate-200 sm:text-lg sm:leading-8">
                  Traditional software asks a problem to fit inside an existing
                  application. SOLVEX begins somewhere else: with the problem, the
                  solution it demands, and the purpose-built software that can follow.
                </p>


              </div>

              {/* Hero Right: Dimensional Orbital Geometric Visual */}
              <div className="lg:col-span-5">
                <InfiniteSpaceVisual />
              </div>
            </div>
          </div>
        </section>

        {/* FEATURED FULL-WIDTH BANNER — User Attached Image #3 */}
        <section
          aria-label="DAISY AI OS — Built Upon The Infinite Space Solution Engine banner"
          className="relative border-y border-white/15 bg-[#050608]/65 py-8 backdrop-blur-sm sm:py-12"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div
              data-daisy-target="daisy-banner"
              className="overflow-hidden rounded-xl border border-white/20 bg-[#050608] shadow-2xl shadow-black/60"
            >
              <img
                src={BANNER_URL}
                alt="DAISY AI OS Coming Soon — Smarter, Safer, More Powerful — Built Upon The Infinite Space Solution Engine"
                referrerPolicy="no-referrer"
                className="block h-auto w-full object-contain"
              />
            </div>
          </div>
        </section>

        {/* SINGULARITY INFRASTRUCTURE POSITIONING */}
        <SingularitySection />

        {/* WHAT IS SOLVEX & ABOUT SOLVEX */}
        <section
          id="about"
          aria-labelledby="about-heading"
          className="relative border-t border-white/10 bg-[#050608]/25 py-24 sm:py-28"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-12 lg:grid-cols-12 lg:items-start">
              <div
                data-daisy-target="about-intro"
                className="rounded-xl border border-white/10 bg-[#06090F]/82 p-6 backdrop-blur-md sm:p-8 lg:col-span-6"
              >
                <p className="text-sm font-medium text-cyan-400">
                  What Is SOLVEX? · About SOLVEX
                </p>
                <h2
                  id="about-heading"
                  className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl"
                >
                  A different path from operational need to verified software.
                </h2>
                <p className="mt-5 text-base leading-7 text-slate-200">
                  SOLVEX is the Infinite Space Solution Engine. It exists to approach
                  problems as problems—rather than treating every business challenge as a
                  request to purchase, configure, or bend a predefined software product.
                </p>
                <p className="mt-4 text-base leading-7 text-slate-300">
                  Conventional software development asks organizations to reshape their
                  processes around the rigid assumptions of existing applications. SOLVEX
                  reverses that relationship: the problem is the starting point, a
                  proposed solution is developed around its actual constraints,
                  independent verification evaluates whether the solution holds, and—only
                  following solution verification and applicable authorization—purpose-built
                  just-in-time software may be generated for separate testing, runtime
                  verification, and approval before delivery.
                </p>
                <p className="mt-4 text-base leading-7 text-slate-300">
                  Its commercial vision is equally direct: make approved purpose-built
                  software, just-in-time software offerings, and SOLVEX products and
                  services commercially accessible through a structured public marketplace
                  at <span className="font-mono text-white">uarefake.com</span>, while
                  maintaining strict separation from operational execution at{' '}
                  <span className="font-mono text-cyan-300">uarefake.space</span>.
                </p>
              </div>

              {/* Structural Path Comparison */}
              <div className="grid gap-6 sm:grid-cols-2 lg:col-span-6">
                <div
                  data-daisy-target="conventional-card"
                  className="rounded-xl border border-white/12 bg-[#090C12]/85 p-6 backdrop-blur-md"
                >
                  <p className="font-mono text-xs text-slate-400">
                    Conventional Model
                  </p>
                  <h3 className="mt-2 text-lg font-semibold text-white">
                    Application-First Software
                  </h3>
                  <ol className="mt-5 space-y-3.5 border-t border-white/10 pt-5 text-sm leading-6 text-slate-300">
                    <li>1. Select from an existing catalog of generic applications.</li>
                    <li>2. Adapt operational workflows to fit predefined screens and rules.</li>
                    <li>3. Absorb unused bloat alongside unresolved edge cases.</li>
                    <li>4. Rely on broad product claims rather than problem-specific proof.</li>
                  </ol>
                </div>

                <div
                  data-daisy-target="about-solvex-card"
                  className="rounded-xl border border-cyan-500/40 bg-[#0B111B]/88 p-6 backdrop-blur-md"
                >
                  <p className="font-mono text-xs text-cyan-400">
                    SOLVEX Architecture
                  </p>
                  <h3 className="mt-2 text-lg font-semibold text-white">
                    Problem-First Solution Engine
                  </h3>
                  <ol className="mt-5 space-y-3.5 border-t border-white/10 pt-5 text-sm leading-6 text-slate-200">
                    <li>1. Begin with the actual problem, constraints, and desired result.</li>
                    <li>2. Process the problem and develop a solution shaped around it.</li>
                    <li>3. Separate variables and submit the proposed solution to independent verification.</li>
                    <li>4. Following solution verification and authorization, generate purpose-built JIT software for separate testing and approval.</li>
                  </ol>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* THE SOLVEX PHILOSOPHY & ARCHITECTURAL DISTINCTIONS */}
        <PhilosophySection />

        {/* THE TECHNOLOGY, 7-STEP ARCHITECTURE & SPECIFICATIONS */}
        <ArchitectureSection />

        {/* CAPABILITIES SECTION */}
        <section
          id="capabilities"
          aria-labelledby="capabilities-heading"
          className="relative border-t border-white/10 bg-[#050608]/25 py-24 sm:py-28"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl rounded-xl border border-white/10 bg-[#06090F]/80 p-6 backdrop-blur-md sm:p-8">
              <p className="text-sm font-medium text-cyan-400">Capabilities</p>
              <h2
                id="capabilities-heading"
                className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl"
              >
                Engineered for precision business and technical demands.
              </h2>
              <p className="mt-4 text-base leading-7 text-slate-300">
                SOLVEX focuses on concrete structural capabilities that matter to
                executives, engineering teams, and commercial organizations—without
                inflated promises or unverified claims.
              </p>
            </div>

            {/* Asymmetric Bento Grid */}
            <div
              data-daisy-target="capabilities-grid"
              className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4"
            >
              {CAPABILITIES.map((cap) => (
                <article
                  key={cap.index}
                  className={`flex flex-col justify-between rounded-xl border border-white/12 p-6 backdrop-blur-md transition-colors duration-150 hover:border-cyan-500/45 ${
                    cap.featured
                      ? 'lg:col-span-2 bg-[#0D131D]/85'
                      : 'lg:col-span-2 bg-[#0A0E15]/82'
                  }`}
                >
                  <div>
                    <div className="flex items-baseline justify-between gap-4">
                      <span className="font-mono text-xs font-semibold text-cyan-400 tabular-nums">
                        {cap.index}
                      </span>
                      <span className="text-xs text-slate-400">SOLVEX Capability</span>
                    </div>
                    <h3 className="mt-3 text-lg font-semibold text-white">
                      {cap.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-6 text-slate-200">
                      {cap.description}
                    </p>
                  </div>

                  <p className="mt-5 border-t border-white/10 pt-4 text-xs leading-5 text-slate-300">
                    <span className="font-semibold text-white">
                      Organizational value:{' '}
                    </span>
                    {cap.businessValue}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* OPERATIONAL TERMINAL DESTINATION — all actions live on .space */}
        <section
          id="marketplace"
          aria-labelledby="terminal-destination-heading"
          className="relative border-t border-white/10 bg-[#06080C]/45 py-24 sm:py-28"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div
              data-daisy-target="marketplace-catalog"
              className="rounded-xl border border-cyan-500/30 bg-[#06090F]/88 p-7 shadow-[0_0_60px_rgba(6,182,212,0.08)] backdrop-blur-md sm:p-10"
            >
              <p className="font-mono text-xs font-semibold tracking-[0.2em] text-cyan-400">
                THE SOLVEX OPERATIONAL ENVIRONMENT
              </p>
              <h2
                id="terminal-destination-heading"
                className="mt-4 max-w-3xl text-3xl font-semibold tracking-tight text-white sm:text-4xl"
              >
                The introduction ends here. The real work happens inside the terminal.
              </h2>
              <p className="mt-5 max-w-3xl text-base leading-7 text-slate-300">
                uarefake.com introduces SOLVEX. The operational experience lives at
                uarefake.space, where visitors can make business inquiries, submit
                problems, enter the guest portal, and inspect actual processing,
                verification, and evidence.
              </p>
              <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  {
                    title: 'Business Inquiry',
                    description: 'Reach the SOLVEX team about business needs and partnerships.',
                  },
                  {
                    title: 'Problem Submission',
                    description: 'Bring a real operational problem for processing and solution development.',
                  },
                  {
                    title: 'Guest Portal',
                    description: 'Explore the experience without creating a customer account.',
                  },
                  {
                    title: 'Proof Terminal',
                    description: 'Inspect execution, verification results, evidence, and release status.',
                  },
                ].map((item) => (
                  <article
                    key={item.title}
                    className="rounded-lg border border-white/10 bg-[#0A101A]/85 p-5"
                  >
                    <h3 className="text-base font-semibold text-white">{item.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-slate-300">{item.description}</p>
                  </article>
                ))}
              </div>
              <p className="mt-8 font-mono text-xs tracking-[0.16em] text-cyan-300">
                DAISY WILL TAKE YOU INSIDE.
              </p>
            </div>
          </div>
        </section>

      </main>

      <Footer onOpenLegal={(docType) => setLegalDoc(docType)} />

      {/* Privacy Policy & Terms of Service Modal */}
      <LegalModal
        documentType={legalDoc}
        onClose={() => setLegalDoc(null)}
      />

      {/* Daisy completes the public introduction, enters the portal, then hands off to .space. */}
      <div className={isPortalTransitioning ? 'daisy-portal-exit' : undefined}>
        <SolvexHolographicGuide
          activeSection={activeSection as WalkthroughSectionId}
          onOpenLegal={(docType) => setLegalDoc(docType)}
          onWalkthroughComplete={() => setIsPortalTransitioning(true)}
        />
      </div>

      {isPortalTransitioning && (
        <div className="portal-transition" role="status" aria-live="polite">
          <div className="portal-transition__aperture" aria-hidden="true">
            <div className="portal-transition__core" />
          </div>
          <p className="portal-transition__label">
            ENTERING THE SOLVEX OPERATIONAL TERMINAL
          </p>
        </div>
      )}
    </div>
  );
}
