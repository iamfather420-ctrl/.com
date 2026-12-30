import {
  ARCHITECTURE_SPECS,
  AUTHORITY_CHAIN,
  CAPABILITIES,
  CORE_PRINCIPLES,
  ENGINE_STEPS,
  PROOF_CHAIN,
  SINGULARITY_PRINCIPLES,
  SINGULARITY_STAGES,
} from '../data/solvexContent';
import type { ExtendedHologramGesture } from './HologramHuman3D';
import type { WalkthroughSectionId } from './daisyAdapter';

export interface PageTopicMatch {
  id: string;
  sectionId: WalkthroughSectionId;
  selector: string;
  title: string;
  spokenAnswer: string;
  gesture: ExtendedHologramGesture;
  /** Optional interactive DOM trigger (e.g., selecting a specific 7-stage step or philosophy tab) */
  clickSelector?: string;
  /** Optional text match inside clickSelector buttons */
  clickButtonText?: string;
  score: number;
}

interface PageTopicEntry {
  id: string;
  sectionId: WalkthroughSectionId;
  selector: string;
  title: string;
  keywords: string[];
  phrases: string[];
  spokenAnswer: string;
  gesture: ExtendedHologramGesture;
  clickSelector?: string;
  clickButtonText?: string;
  /** Optional item number (e.g. 1..8) for numbered queries like "stage 4" or "capability 3" */
  itemNumber?: number;
  numberCategory?: 'engine-stage' | 'singularity-stage' | 'capability' | 'principle';
}

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'to', 'of', 'in', 'on', 'at', 'by', 'for', 'with', 'about', 'from',
  'as', 'into', 'like', 'through', 'after', 'over', 'between', 'out',
  'against', 'during', 'without', 'before', 'under', 'around', 'among',
  'what', 'whats', 'which', 'who', 'whom', 'whose', 'where', 'when', 'why', 'how',
  'can', 'could', 'would', 'should', 'will', 'do', 'does', 'did',
  'tell', 'me', 'explain', 'describe', 'show', 'talk', 'say', 'says', 'mean', 'means',
  'that', 'this', 'these', 'those', 'it', 'its', 'they', 'them', 'their',
  'you', 'your', 'we', 'our', 'i', 'my', 'please', 'daisy', 'hey', 'part', 'section', 'page',
]);

function tokenize(input: string): string[] {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9.\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
}

function parseSpokenNumber(input: string): number | null {
  const digitMatch = input.match(/\b0?([1-9])\b/);
  if (digitMatch) return Number(digitMatch[1]);
  const words: Record<string, number> = {
    one: 1, first: 1,
    two: 2, second: 2,
    three: 3, third: 3,
    four: 4, fourth: 4,
    five: 5, fifth: 5,
    six: 6, sixth: 6,
    seven: 7, seventh: 7,
    eight: 8, eighth: 8,
  };
  for (const [word, num] of Object.entries(words)) {
    if (new RegExp(`\\b${word}\\b`, 'i').test(input)) return num;
  }
  return null;
}

function buildPageTopics(): PageTopicEntry[] {
  const topics: PageTopicEntry[] = [
    // === HERO & BANNER ===
    {
      id: 'hero-overview',
      sectionId: 'home',
      selector: '[data-daisy-target="hero-panel"]',
      title: 'Hero — Problems Are Obsolete',
      phrases: [
        'problems are obsolete',
        'finite becomes infinite',
        'infinite space solution engine',
        'hero section',
        'top of the page',
        'orbital visual',
      ],
      keywords: ['hero', 'headline', 'finite', 'infinite', 'obsolete', 'banner', 'entrance', 'opening'],
      spokenAnswer:
        'At the top of the page, SOLVEX introduces its core premise: Problems Are Obsolete — asking what happens when finite becomes infinite. Instead of forcing your problem to fit inside an existing application, SOLVEX starts with the problem, develops the solution it demands, and only then builds purpose-built software.',
      gesture: 'pointLeft',
    },
    {
      id: 'daisy-ai-os-banner',
      sectionId: 'home',
      selector: '[data-daisy-target="daisy-banner"]',
      title: 'DAISY AI OS Banner',
      phrases: [
        'daisy ai os',
        'coming soon',
        'smarter safer more powerful',
        'the banner',
        'image banner',
        'daisy banner',
      ],
      keywords: ['daisy', 'os', 'banner', 'smarter', 'safer', 'powerful', 'coming', 'soon'],
      spokenAnswer:
        'That featured banner previews DAISY AI OS — Coming Soon: Smarter, Safer, More Powerful, built upon The Infinite Space Solution Engine. It represents the planned next-generation intelligence layer connected to SOLVEX.',
      gesture: 'pointLeft',
    },

    // === SINGULARITY SECTION ===
    {
      id: 'singularity-thesis',
      sectionId: 'singularity',
      selector: '#singularity-heading',
      title: 'Funding the Stability of Singularity',
      phrases: [
        'funding the stability of singularity',
        'stability of singularity',
        'autonomy is accelerating',
        'autonomy creates capability',
        'infrastructure thesis',
      ],
      keywords: ['singularity', 'funding', 'stability', 'autonomy', 'autonomous', 'accelerating', 'thesis'],
      spokenAnswer:
        'This section lays out the SOLVEX infrastructure thesis: Funding the Stability of Singularity. As autonomous systems grow more capable, capability alone does not establish correctness. SOLVEX is being developed as the verification and execution layer that makes autonomous outputs verifiable, accountable, and executable.',
      gesture: 'present',
    },
    {
      id: 'singularity-proposition',
      sectionId: 'singularity',
      selector: '[data-daisy-target="singularity-proposition"]',
      title: 'The Infrastructure Proposition',
      phrases: [
        'infrastructure proposition',
        'acceleration of autonomy',
        'outcomes dependable',
        'investment statement',
      ],
      keywords: ['proposition', 'dependable', 'investment', 'economy', 'closing'],
      spokenAnswer:
        'Here is the closing infrastructure proposition: we are not funding the acceleration of autonomy — we are funding the infrastructure required to make its outcomes dependable. It is an ambitious verification and execution infrastructure layer, without overclaiming universal problem-solving.',
      gesture: 'present',
    },

    // === ABOUT & COMPARISON CARDS ===
    {
      id: 'about-solvex',
      sectionId: 'about',
      selector: '[data-daisy-target="about-intro"]',
      title: 'What Is SOLVEX / About SOLVEX',
      phrases: ['what is solvex', 'about solvex', 'operational need to verified software'],
      keywords: ['about', 'overview', 'mission', 'commercial', 'vision', 'reverse', 'reverses'],
      spokenAnswer:
        'About SOLVEX explains how SOLVEX reverses conventional software. The problem is the starting point, a solution is shaped around its real constraints, independent verification checks whether it holds, and only after verification and authorization is purpose-built just-in-time software generated for separate testing inside uarefake.space.',
      gesture: 'pointLeft',
    },
    {
      id: 'conventional-model-card',
      sectionId: 'about',
      selector: '[data-daisy-target="conventional-card"]',
      title: 'Conventional Model — Application-First Software',
      phrases: [
        'conventional model',
        'application first',
        'traditional software',
        'unused bloat',
        'generic applications',
      ],
      keywords: ['conventional', 'traditional', 'application-first', 'bloat', 'generic', 'compare', 'comparison'],
      spokenAnswer:
        'The Conventional Model card shows the four limits of application-first software: picking from a generic catalog, bending your workflows to fit predefined screens, absorbing unused bloat alongside unresolved edge cases, and relying on broad claims instead of problem-specific proof.',
      gesture: 'pointLeft',
    },
    {
      id: 'solvex-problem-first-card',
      sectionId: 'about',
      selector: '[data-daisy-target="about-solvex-card"]',
      title: 'SOLVEX Architecture — Problem-First Solution Engine',
      phrases: ['problem first', 'problem-first solution engine', 'solvex architecture card'],
      keywords: ['problem-first', 'path', 'card', 'reverse'],
      spokenAnswer:
        'The Problem-First Solution Engine card outlines the SOLVEX path: begin with the actual problem and constraints, develop a solution shaped around it, separate variables for independent verification, and only after verification and authorization generate purpose-built just-in-time software for separate testing and approval.',
      gesture: 'touchScreen',
    },

    // === SOLUTION VS SOFTWARE VERIFICATION ===
    {
      id: 'solution-vs-software-verification',
      sectionId: 'technology',
      selector: '#technology',
      title: 'Solution Verification vs. Software Verification',
      phrases: [
        'solution verification vs software verification',
        'solution verification is not software verification',
        'generated solution is not automatically',
        'runtime verification',
      ],
      keywords: ['distinction', 'runtime', 'testing', 'build', 'functional', 'automatically', 'production-ready'],
      spokenAnswer:
        'This notice draws a critical boundary: a generated solution is not automatically verified, and verifying a solution is not the same as verifying software. Generated just-in-time software must still go through its own build, functional testing, runtime verification, independent assessment, and approval exclusively inside uarefake.space.',
      gesture: 'present',
    },

    // === ARCHITECTURE SPECS ===
    {
      id: 'architecture-specs-overview',
      sectionId: 'technology',
      selector: '[data-daisy-target="technology-specs"]',
      title: 'Documented Architecture Specifications',
      phrases: [
        'architecture specifications',
        '120 paradoxes',
        '88 dfrl',
        '32 dh',
        '54 canonical dn nodes',
        'dn node topology',
        'paradox composition',
      ],
      keywords: ['specifications', 'specs', '120', '88', '32', '54', 'dfrl', 'dh', 'dn', 'nodes', 'topology', 'matrix', 'paradoxes'],
      spokenAnswer:
        'The Documented Architecture Specifications show 120 documented paradoxes — split into 88 DFRL paradoxes and 32 DH paradoxes — plus 54 canonical DN structural nodes arranged in a 9 by 6 matrix. Importantly, these are specification figures only; not every paradox or node executes in every run.',
      gesture: 'pointLeft',
    },

    // === MARKETPLACE ===
    {
      id: 'marketplace-overview',
      sectionId: 'marketplace',
      selector: '[data-daisy-target="marketplace-catalog"]',
      title: 'SOLVEX Commercial Marketplace',
      phrases: [
        'commercial marketplace',
        'why is the marketplace empty',
        'no products released',
        'catalog preparing for release',
        'planned commercial categories',
        'paypal checkout',
      ],
      keywords: ['marketplace', 'catalog', 'empty', 'products', 'buy', 'purchase', 'paypal', 'cart', 'categories', 'store', 'shop'],
      spokenAnswer:
        'The SOLVEX Commercial Marketplace currently lists zero released products on purpose — catalog preparing for release. Nothing is listed until it passes independent verification, separate software testing, and formal commercial approval. It is structured for four categories: approved JIT software, purpose-built business software, SOLVEX products, and SOLVEX services, with PayPal Checkout ready once offerings qualify.',
      gesture: 'pointLeft',
    },

    // === SOLVEX FOR NONPROFITS ===
    {
      id: 'nonprofits-application',
      sectionId: 'nonprofits',
      selector: '[data-daisy-target="nonprofit-application"]',
      title: 'SOLVEX for Nonprofits',
      phrases: [
        'solvex for nonprofits',
        'nonprofit application',
        'apply as a nonprofit',
        'tax exempt',
        '501c3',
      ],
      keywords: ['nonprofit', 'nonprofits', 'charity', 'ein', 'tax-exempt', '501c3'],
      spokenAnswer:
        'This is the SOLVEX for Nonprofits application. Eligible organizations can apply for reviewed access. Free use is granted only after review, and submitting the form is not automatic approval.',
      gesture: 'present',
    },

    // === ACCESS PATHWAYS: GUEST PROFILE, BUSINESS INQUIRY & PARTNERSHIP ===
    {
      id: 'guest-profile-access',
      sectionId: 'contact',
      selector: '[data-daisy-target="guest-profile-button"]',
      title: 'Guest Profile & RAN Testing Environment',
      phrases: [
        'guest profile',
        'guest account',
        'guest environment',
        'guest access',
        'experience ran',
        'no account registration',
        'testing experience',
        'guest',
      ],
      keywords: ['guest', 'profile', 'ran', 'trial', 'demo', 'test', 'testing', 'registration', 'explore'],
      spokenAnswer:
        'Right here is the Guest Profile button. You can select it to enter the guest environment, explore SOLVEX, experience RAN, and access the available testing experience with no account registration required.',
      gesture: 'pointLeft',
    },
    {
      id: 'partnership-access',
      sectionId: 'contact',
      selector: '[data-daisy-target="partnership-button"]',
      title: 'Partnership Information & Access',
      phrases: [
        'partnership',
        'partnership access',
        'partnership inquiry',
        'develop a partnership',
        'working with us',
        'collaboration',
        'partner with',
      ],
      keywords: ['partnership', 'partner', 'collaborate', 'collaboration', 'alliance', 'joint'],
      spokenAnswer:
        'Here is the Partnership Access pathway. Select Partnership Inquiry to connect directly with our team about working with us, developing a partnership, or exploring what collaboration could look like.',
      gesture: 'pointLeft',
    },

    // === CONTACT & INTAKE ===
    {
      id: 'contact-section',
      sectionId: 'contact',
      selector: '[data-daisy-target="contact-form"]',
      title: 'Public Business Inquiries & Contact Form',
      phrases: [
        'contact form',
        'business inquiries',
        'business inquiry',
        'public inquiry',
        'inquiry types',
        'environment boundary',
        'how do i contact',
      ],
      keywords: ['contact', 'inquiry', 'inquiries', 'form', 'email', 'reach', 'submit', 'intake', 'receipt'],
      spokenAnswer:
        'Here is the Business Inquiry access and public inquiry form on uarefake.com. Organizations can bring forward specific operational challenges and explore how SOLVEX can develop solutions around actual business requirements, while operational execution remains separate on uarefake.space.',
      gesture: 'pointLeft',
    },

    // === FOOTER & DOMAIN BOUNDARY ===
    {
      id: 'footer-and-domains',
      sectionId: 'contact',
      selector: '[data-daisy-target="site-footer"]',
      title: 'Footer & uarefake.com vs uarefake.space',
      phrases: [
        'bottom of the page',
        'footer',
        'uarefake.space',
        'uarefake.com',
        'operational environment',
        'privacy policy',
        'terms of service',
      ],
      keywords: ['footer', 'bottom', 'domain', 'uarefake', 'space', 'terminal', 'copyright', 'legal', 'privacy', 'terms'],
      spokenAnswer:
        'The footer summarizes SOLVEX headquarters at uarefake.com, provides quick navigation, Privacy Policy, and Terms of Service links, and points to the strictly separate protected operational environment at uarefake.space where execution, testing, and verification evidence live.',
      gesture: 'pointLeft',
    },
  ];

  // Add all 6 Singularity stages individually
  for (const stage of SINGULARITY_STAGES) {
    const num = Number(stage.number);
    topics.push({
      id: `singularity-stage-${stage.number}`,
      sectionId: 'singularity',
      selector: '[data-daisy-target="singularity-stages"]',
      title: `Singularity Stage ${stage.number}: ${stage.title}`,
      phrases: [
        `singularity stage ${num}`,
        `singularity step ${num}`,
        stage.title.toLowerCase(),
        stage.label.toLowerCase(),
      ],
      keywords: [...tokenize(stage.title), ...tokenize(stage.description), stage.layer.toLowerCase(), 'singularity'],
      spokenAnswer: `Singularity stage ${num}, ${stage.title}, sits in the ${stage.layer} layer: ${stage.description}`,
      gesture: 'pointLeft',
      itemNumber: num,
      numberCategory: 'singularity-stage',
    });
  }

  // Add all 4 Singularity principles
  for (const p of SINGULARITY_PRINCIPLES) {
    topics.push({
      id: `singularity-principle-${tokenize(p.statement).slice(0, 2).join('-')}`,
      sectionId: 'singularity',
      selector: '[data-daisy-target="singularity-stages"]',
      title: p.statement,
      phrases: [p.statement.toLowerCase().replace(/≠/g, 'is not')],
      keywords: [...tokenize(p.statement), ...tokenize(p.detail)],
      spokenAnswer: `${p.statement.replace(/≠/g, ' is not ')} ${p.detail}`,
      gesture: 'present',
    });
  }

  // Add all 6 Philosophy Core Principles individually
  CORE_PRINCIPLES.forEach((p, idx) => {
    const num = idx + 1;
    topics.push({
      id: `philosophy-principle-${num}`,
      sectionId: 'philosophy',
      selector: '[data-daisy-target="philosophy-principles"]',
      title: `Principle 0${num}: ${p.title}`,
      phrases: [
        `principle ${num}`,
        `core principle ${num}`,
        p.title.toLowerCase().replace(/\.$/, ''),
      ],
      keywords: [...tokenize(p.title), ...tokenize(p.statement), ...tokenize(p.rationale), 'philosophy', 'principle'],
      spokenAnswer: `Philosophy principle ${num}, ${p.title} ${p.statement} ${p.rationale}`,
      gesture: 'present',
      itemNumber: num,
      numberCategory: 'principle',
    });
  });

  // Add all 4 Authority & Execution Distinctions (auto-clicks Authority & Execution tab!)
  for (const item of AUTHORITY_CHAIN) {
    topics.push({
      id: `distinction-authority-${item.term.toLowerCase()}`,
      sectionId: 'philosophy',
      selector: '[data-daisy-target="philosophy-distinctions"]',
      title: `Distinction: ${item.term}`,
      phrases: [
        `what is ${item.term.toLowerCase()}`,
        `${item.term.toLowerCase()} distinction`,
        'authority and execution',
        'capability is not authority',
        'authority is not authorization',
      ],
      keywords: [item.term.toLowerCase(), ...tokenize(item.meaning), ...tokenize(item.whyItMatters), 'authority', 'distinction'],
      spokenAnswer: `In SOLVEX's architectural distinctions, ${item.term} means: ${item.meaning} ${item.whyItMatters}`,
      gesture: 'pointLeft',
      clickSelector: '[data-daisy-target="philosophy-distinctions"] [role="tab"]',
      clickButtonText: 'Authority & Execution',
    });
  }

  // Add all 3 Evidence & Proof Distinctions (auto-clicks Evidence & Proof tab!)
  for (const item of PROOF_CHAIN) {
    topics.push({
      id: `distinction-proof-${item.term.toLowerCase()}`,
      sectionId: 'philosophy',
      selector: '[data-daisy-target="philosophy-distinctions"]',
      title: `Distinction: ${item.term}`,
      phrases: [
        `what is ${item.term.toLowerCase()}`,
        `${item.term.toLowerCase()} distinction`,
        'evidence and proof',
        'information is not evidence',
        'evidence is not proof',
      ],
      keywords: [item.term.toLowerCase(), ...tokenize(item.meaning), ...tokenize(item.whyItMatters), 'proof', 'evidence', 'distinction'],
      spokenAnswer: `Under Evidence and Proof, ${item.term} means: ${item.meaning} ${item.whyItMatters}`,
      gesture: 'pointLeft',
      clickSelector: '[data-daisy-target="philosophy-distinctions"] [role="tab"]',
      clickButtonText: 'Evidence & Proof',
    });
  }

  // Add all 7 Engine Architecture Steps individually (auto-clicks the exact step button!)
  for (const step of ENGINE_STEPS) {
    const num = Number(step.number);
    topics.push({
      id: `engine-step-${step.number}`,
      sectionId: 'technology',
      selector: '[data-daisy-target="technology-steps"]',
      title: `Engine Stage ${step.number}: ${step.title}`,
      phrases: [
        `stage ${num}`,
        `step ${num}`,
        `engine stage ${num}`,
        step.title.toLowerCase(),
      ],
      keywords: [...tokenize(step.title), ...tokenize(step.summary), ...tokenize(step.detail), 'stage', 'step', 'technology', 'architecture'],
      spokenAnswer: `Stage ${num} of the SOLVEX architecture is ${step.title}. ${step.detail} Architectural boundary: ${step.boundary}`,
      gesture: 'pointLeft',
      clickSelector: '[data-daisy-target="technology-steps"] button',
      clickButtonText: step.title,
      itemNumber: num,
      numberCategory: 'engine-stage',
    });
  }

  // Add each individual Architecture Spec counter
  for (const spec of ARCHITECTURE_SPECS) {
    topics.push({
      id: `spec-${spec.id}`,
      sectionId: 'technology',
      selector: '[data-daisy-target="technology-specs"]',
      title: `${spec.value} ${spec.label}`,
      phrases: [`${spec.value}`, spec.label.toLowerCase()],
      keywords: [String(spec.value), ...tokenize(spec.label), ...tokenize(spec.detail)],
      spokenAnswer: `That specification shows ${spec.value} ${spec.label}: ${spec.detail} Remember, these figures describe documented architecture specifications rather than guaranteeing every component runs every time.`,
      gesture: 'pointLeft',
    });
  }

  // Add all 8 Capabilities individually
  for (const cap of CAPABILITIES) {
    const num = Number(cap.index);
    topics.push({
      id: `capability-${cap.index}`,
      sectionId: 'capabilities',
      selector: '[data-daisy-target="capabilities-grid"]',
      title: `Capability ${cap.index}: ${cap.title}`,
      phrases: [
        `capability ${num}`,
        cap.title.toLowerCase(),
      ],
      keywords: [...tokenize(cap.title), ...tokenize(cap.description), ...tokenize(cap.businessValue), 'capability', 'capabilities'],
      spokenAnswer: `Capability ${num}, ${cap.title}: ${cap.description} Its organizational value: ${cap.businessValue}`,
      gesture: 'pointLeft',
      itemNumber: num,
      numberCategory: 'capability',
    });
  }

  return topics;
}

const ALL_PAGE_TOPICS = buildPageTopics();

/**
 * Matches any spoken question against EVERY section, stage, principle, distinction,
 * specification, capability, banner, contact form, and footer on the SOLVEX page.
 */
export function matchAnyPageTopic(
  question: string,
  currentSection: WalkthroughSectionId
): PageTopicMatch | null {
  const lower = question.toLowerCase().trim();
  const qTokens = tokenize(lower);
  const spokenNum = parseSpokenNumber(lower);

  const wantsStageOrStep = /\b(stage|step|phase)\b/i.test(lower);
  const wantsCapability = /\b(capabilit|item|card)\b/i.test(lower);
  const wantsPrinciple = /\b(principle|rule|philosophy)\b/i.test(lower);
  const mentionsSingularity = /\bsingularity\b/i.test(lower);
  const mentionsTech = /\b(tech|technology|engine|architecture|paradox)\b/i.test(lower);

  let best: PageTopicMatch | null = null;

  for (const entry of ALL_PAGE_TOPICS) {
    let score = 0;

    // 1. Exact phrase matches carry high precision weight
    for (const phrase of entry.phrases) {
      if (phrase.length >= 3 && lower.includes(phrase)) {
        score += phrase.split(' ').length >= 2 ? 16 : 8;
      }
    }

    // 2. Numbered stage/capability/principle lookup ("stage 4", "capability 5", "principle 3")
    if (spokenNum !== null && entry.itemNumber === spokenNum) {
      if (entry.numberCategory === 'capability' && wantsCapability) {
        score += 24;
      } else if (entry.numberCategory === 'principle' && wantsPrinciple) {
        score += 24;
      } else if (entry.numberCategory === 'singularity-stage' && wantsStageOrStep) {
        score += mentionsSingularity ? 26 : currentSection === 'singularity' && !mentionsTech ? 22 : 12;
      } else if (entry.numberCategory === 'engine-stage' && wantsStageOrStep) {
        score += mentionsTech ? 26 : currentSection !== 'singularity' || !mentionsSingularity ? 20 : 12;
      }
    }

    // 3. Token overlap with title & keywords
    const titleLower = entry.title.toLowerCase();
    for (const tok of qTokens) {
      if (titleLower.includes(tok)) {
        score += 4.5;
      } else if (entry.keywords.some((k) => k === tok || (tok.length >= 4 && k.includes(tok)))) {
        score += 2.2;
      }
    }

    // 4. Mild contextual tie-breaker if user asks ambiguously while already viewing that section
    if (score >= 4 && entry.sectionId === currentSection) {
      score += 2.0;
    }

    if (score > (best?.score ?? 0)) {
      best = {
        id: entry.id,
        sectionId: entry.sectionId,
        selector: entry.selector,
        title: entry.title,
        spokenAnswer: entry.spokenAnswer,
        gesture: entry.gesture,
        clickSelector: entry.clickSelector,
        clickButtonText: entry.clickButtonText,
        score,
      };
    }
  }

  return best && best.score >= 7.5 ? best : null;
}

/**
 * Live DOM fallback: if a visitor asks about ANY specific card, quote, heading, or text
 * visible anywhere on the page that wasn't caught by structured topics, scans real page
 * elements in the DOM, returns the matching element to scroll/point to, and summarizes it!
 */
export function findLiveDomMatch(question: string): {
  element: HTMLElement;
  sectionId: WalkthroughSectionId;
  summary: string;
} | null {
  if (typeof document === 'undefined') return null;
  const qTokens = tokenize(question);
  if (qTokens.length === 0) return null;

  const candidates = Array.from(
    document.querySelectorAll<HTMLElement>(
      'main article, main [data-daisy-target], main li, main section > div > div, footer'
    )
  );

  let bestEl: HTMLElement | null = null;
  let bestScore = 0;

  for (const el of candidates) {
    const text = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
    if (text.length < 24 || text.length > 900) continue;
    const textLower = text.toLowerCase();

    let hits = 0;
    for (const tok of qTokens) {
      if (textLower.includes(tok)) hits += tok.length >= 5 ? 2 : 1;
    }

    // Prefer tighter, more specific cards over giant wrapper sections
    const specificityBonus = text.length < 380 ? 1.25 : 1.0;
    const score = hits * specificityBonus;

    if (score > bestScore) {
      bestScore = score;
      bestEl = el;
    }
  }

  if (!bestEl || bestScore < 3.5) return null;

  const parentSection = bestEl.closest('section[id]') as HTMLElement | null;
  const rawId = parentSection?.id || 'home';
  const validSections: WalkthroughSectionId[] = [
    'home',
    'singularity',
    'about',
    'philosophy',
    'technology',
    'capabilities',
    'marketplace',
    'nonprofits',
    'contact',
  ];
  const sectionId: WalkthroughSectionId = validSections.includes(rawId as WalkthroughSectionId)
    ? (rawId as WalkthroughSectionId)
    : 'contact';

  const heading = bestEl.querySelector('h1, h2, h3, h4')?.textContent?.trim();
  const paragraphs = Array.from(bestEl.querySelectorAll('p'))
    .map((p) => p.textContent?.replace(/\s+/g, ' ').trim() || '')
    .filter((t) => t.length > 15);

  const rawSummary =
    paragraphs.slice(0, 2).join(' ') ||
    (bestEl.innerText || bestEl.textContent || '').replace(/\s+/g, ' ').trim();

  const clipped =
    rawSummary.length > 290 ? `${rawSummary.slice(0, 285).replace(/\s+\S*$/, '')}.` : rawSummary;

  const summary = heading
    ? `Right here under ${heading}: ${clipped}`
    : `Here is what that part of the page says: ${clipped}`;

  return { element: bestEl, sectionId, summary };
}
