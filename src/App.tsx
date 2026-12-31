import { lazy, Suspense, useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Navbar } from './components/Navbar';
import { OpticalTunnelBackground } from './components/OpticalTunnelBackground';
import { InfiniteSpaceVisual } from './components/InfiniteSpaceVisual';
import { SingularitySection } from './components/SingularitySection';
import { PhilosophySection } from './components/PhilosophySection';
import { ArchitectureSection } from './components/ArchitectureSection';
import { MarketplaceSection } from './components/MarketplaceSection';
import { NonprofitApplicationSection } from './components/NonprofitApplicationSection';
import { ProductDetailModal } from './components/ProductDetailModal';
import { CartDrawer } from './components/CartDrawer';
import { ContactSection } from './components/ContactSection';
import { Footer } from './components/Footer';
import { LegalDocumentId, LegalDocumentType, LegalModal } from './components/LegalModal';
import type { WalkthroughSectionId } from './hologram/daisyAdapter';
import { CAPABILITIES } from './data/solvexContent';
import {
  CartItem,
  MarketplaceProduct,
  isProductPurchasable,
} from './data/catalog';
import { parseAuthoritativePublishedCatalog } from './data/catalogValidation';
import {
  describeCheckoutReadiness,
  paymentsStateFromCatalog,
  paymentsStateFromHealth,
  type PaymentsState,
} from './data/checkoutState';

const SolvexHolographicGuide = lazy(() =>
  import('./components/SolvexHolographicGuide').then((module) => ({
    default: module.SolvexHolographicGuide,
  }))
);

const BANNER_URL =
  '/assets/aistudio/daisy-banner.webp';

async function readBackendPaymentsState(catalogEndpoint: string): Promise<PaymentsState> {
  try {
    const healthUrl = new URL('/healthz', catalogEndpoint).toString();
    const response = await fetch(healthUrl, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    if (!response.ok) return 'unknown';
    return paymentsStateFromHealth(await response.json());
  } catch {
    return 'unknown';
  }
}

const SECTION_IDS = [
  'home',
  'singularity',
  'about',
  'philosophy',
  'technology',
  'capabilities',
  'marketplace',
  'nonprofits',
  'contact',
] as const;

export default function App() {
  const [activeSection, setActiveSection] = useState<string>('home');
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] =
    useState<MarketplaceProduct | null>(null);
  const [legalDoc, setLegalDoc] = useState<LegalDocumentType>(null);

  useEffect(() => {
    const syncLegalHash = () => {
      const hash = window.location.hash.replace('#', '');
      if (hash === 'privacy' || hash === 'terms' || hash === 'refund' || hash === 'license') {
        setLegalDoc(hash as LegalDocumentId);
      }
    };
    syncLegalHash();
    window.addEventListener('hashchange', syncLegalHash);
    return () => window.removeEventListener('hashchange', syncLegalHash);
  }, []);
  const [isPortalTransitioning, setIsPortalTransitioning] = useState(false);
  const [marketplaceProducts, setMarketplaceProducts] = useState<MarketplaceProduct[]>([]);
  const [catalogStatus, setCatalogStatus] = useState<'loading' | 'ready' | 'unavailable'>('loading');
  const [marketplacePersistencePending, setMarketplacePersistencePending] = useState(false);
  const [daisyRequested, setDaisyRequested] = useState(false);
  const [paymentsState, setPaymentsState] = useState<PaymentsState>('unknown');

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

  useEffect(() => {
    let cancelled = false;
    const loadCatalog = async () => {
      try {
        const catalogEndpoint = import.meta.env?.VITE_SOLVEX_MARKETPLACE_CATALOG_URL?.trim() ||
          'https://solvex-kinetic-120-clone.onrender.com/api/enterprise/marketplace/catalog';
        const response = await fetch(catalogEndpoint, {
          headers: { Accept: 'application/json' },
          cache: 'no-store',
        });
        if (!response.ok) throw new Error(`Catalog request failed: ${response.status}`);
        const payload = await response.json();
        const safeProducts = parseAuthoritativePublishedCatalog(payload);
        if (!cancelled) {
          setMarketplacePersistencePending(payload.persistence === 'MARKETPLACE_PERSISTENCE_MIGRATION_PENDING');
        }
        let nextPayments = paymentsStateFromCatalog(payload);
        if (nextPayments === 'unknown') {
          nextPayments = await readBackendPaymentsState(catalogEndpoint);
        }
        if (!cancelled) {
          setMarketplaceProducts(safeProducts);
          setCatalogStatus('ready');
          setPaymentsState(nextPayments);
        }
      } catch (error) {
        console.error('[marketplace/catalog]', error);
        const nextPayments = await readBackendPaymentsState(
          import.meta.env?.VITE_SOLVEX_MARKETPLACE_CATALOG_URL?.trim() ||
            'https://solvex-kinetic-120-clone.onrender.com/api/enterprise/marketplace/catalog'
        );
        if (!cancelled) {
          setMarketplaceProducts([]);
          setCatalogStatus('unavailable');
          setPaymentsState(nextPayments);
        }
      }
    };
    void loadCatalog();
    return () => { cancelled = true; };
  }, []);

  const handleAddToCart = (product: MarketplaceProduct) => {
    if (!isProductPurchasable(product)) return;

    setCartItems((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: Math.min(99, item.quantity + 1) }
            : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
    setIsCartOpen(true);
  };

  const handleUpdateQuantity = (productId: string, nextQuantity: number) => {
    if (nextQuantity <= 0) {
      setCartItems((prev) => prev.filter((item) => item.product.id !== productId));
      return;
    }
    const clamped = Math.min(99, Math.floor(nextQuantity));
    setCartItems((prev) =>
      prev.map((item) =>
        item.product.id === productId ? { ...item, quantity: clamped } : item
      )
    );
  };

  const handleRemoveItem = (productId: string) => {
    setCartItems((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const handleClearCart = () => {
    setCartItems([]);
  };

  const totalCartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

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

      <Navbar activeSection={activeSection} />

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

                <div className="mt-9 flex flex-wrap items-center gap-3.5">
                  <a
                    href="https://uarefake.space/guest-preview?source=uarefake.com&entry=problem"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-blue-600 px-6 py-3 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-blue-500"
                  >
                    <span>Enter a Problem</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </a>


                  <a
                    href="#marketplace"
                    className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-white/20 bg-[#0A0E16]/85 px-5 py-3 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:border-cyan-400/50 hover:bg-[#0F1521]"
                  >
                    Explore the Marketplace
                  </a>

                  <a
                    href="#technology"
                    className="inline-flex min-h-[44px] items-center justify-center px-3 py-3 text-sm font-medium text-cyan-300 whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-cyan-200"
                  >
                    Explore the Architecture
                  </a>
                </div>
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
                loading="lazy"
                decoding="async"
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

        {/* SOLVEX COMMERCIAL MARKETPLACE */}
        <MarketplaceSection
          products={marketplaceProducts}
          persistencePending={marketplacePersistencePending}
          catalogStatus={catalogStatus}
          cartCount={totalCartCount}
          onOpenCart={() => setIsCartOpen(true)}
          onSelectProduct={(product) => setSelectedProduct(product)}
          onAddToCart={handleAddToCart}
        />

        <NonprofitApplicationSection onOpenPrivacy={() => setLegalDoc('privacy')} />

        {/* PUBLIC BUSINESS CONTACT FORM */}
        <ContactSection />
      </main>

      <Footer onOpenLegal={(docType) => setLegalDoc(docType)} />

      {/* Reusable Product Detail Modal */}
      <ProductDetailModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
      />

      {/* Marketplace Shopping Cart Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        items={cartItems}
        onClose={() => setIsCartOpen(false)}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
        checkout={describeCheckoutReadiness({
          payments: paymentsState,
          catalogReady: catalogStatus === 'ready',
          purchasableItemCount: cartItems.filter((item) => isProductPurchasable(item.product)).length,
        })}
      />

      {/* Privacy Policy & Terms of Service Modal */}
      <LegalModal
        documentType={legalDoc}
        onClose={() => {
          setLegalDoc(null);
          if (['#privacy', '#terms', '#refund', '#license'].includes(window.location.hash)) {
            history.replaceState(null, '', window.location.pathname + window.location.search);
          }
        }}
      />

      {/* Hologram, presence, and voice load only after the visitor asks for Daisy. */}
      {daisyRequested ? (
        <div className={isPortalTransitioning ? 'daisy-portal-exit' : undefined}>
          <Suspense fallback={null}>
            <SolvexHolographicGuide
              activeSection={activeSection as WalkthroughSectionId}
              onOpenCart={() => setIsCartOpen(true)}
              onCloseCart={() => setIsCartOpen(false)}
              onOpenLegal={(docType) => setLegalDoc(docType)}
              onWalkthroughComplete={() => setIsPortalTransitioning(true)}
            />
          </Suspense>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setDaisyRequested(true)}
          className="fixed bottom-4 right-4 z-40 inline-flex min-h-[44px] items-center rounded-md border border-cyan-400/40 bg-[#071018]/90 px-4 py-2 text-sm font-semibold text-cyan-100 shadow-lg shadow-black/40"
        >
          Open Daisy
        </button>
      )}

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
