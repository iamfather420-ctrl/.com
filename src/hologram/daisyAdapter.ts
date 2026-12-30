import { ARCHITECTURE_SPECS } from '../data/solvexContent';

export type WalkthroughSectionId =
  | 'home'
  | 'singularity'
  | 'about'
  | 'philosophy'
  | 'technology'
  | 'capabilities'
  | 'marketplace'
  | 'nonprofits'
  | 'contact';

export type HologramGesture =
  | 'arrive'
  | 'welcome'
  | 'walk'
  | 'pointLeft'
  | 'touchPanel'
  | 'present'
  | 'converse';

export interface WalkthroughStop {
  sectionId: WalkthroughSectionId;
  title: string;
  panelTitle: string;
  panelDetail: string;
  gesture: HologramGesture;
  spokenText: string;
  simpleText: string;
}

export interface DaisyQueryRequest {
  question: string;
  currentSection: WalkthroughSectionId;
  lastResponse?: string;
  preferSimple?: boolean;
}

export interface DaisyQueryResponse {
  answer: string;
  simpleAnswer: string;
  providerId: string;
  providerLabel: string;
  daisyConnected: boolean;
  navigateToSection?: WalkthroughSectionId;
  suggestedGesture: HologramGesture;
  authoritativeActionTaken: false;
}

export interface HologramIntelligenceProvider {
  readonly id: string;
  readonly name: string;
  readonly isDaisyConnected: boolean;
  readonly statusSummary: string;
  respond: (request: DaisyQueryRequest) => Promise<DaisyQueryResponse>;
}

export interface DaisyAdapterConfig {
  endpointUrl?: string;
  customHandler?: (request: DaisyQueryRequest) => Promise<string>;
}

/**
 * Verified SOLVEX walkthrough sequence mapped directly to actual uarefake.com sections.
 * Never fabricates products, customers, verification verdicts, or operational receipts.
 */
export const WALKTHROUGH_STOPS: readonly WalkthroughStop[] = [
  {
    sectionId: 'home',
    title: 'Welcome to SOLVEX',
    panelTitle: 'SOLVEX — uarefake.com',
    panelDetail: 'The Infinite Space Solution Engine · Problems Are Obsolete',
    gesture: 'welcome',
    spokenText:
      'Welcome to SOLVEX — The Infinite Space Solution Engine. Traditional software forces problems to fit inside existing applications. SOLVEX starts with the problem itself, develops a proposed solution, verifies it independently, and only then moves toward purpose-built just-in-time software.',
    simpleText:
      'Welcome to SOLVEX. Instead of making you adjust to off-the-shelf apps, SOLVEX starts with your problem, designs and checks a solution first, and builds custom software only after verification.',
  },
  {
    sectionId: 'singularity',
    title: 'Funding the Stability of Singularity',
    panelTitle: 'Infrastructure Thesis',
    panelDetail: 'Autonomy creates capability · SOLVEX seeks verifiable execution',
    gesture: 'touchPanel',
    spokenText:
      'As autonomous systems grow more capable, capability alone does not establish correctness. SOLVEX is being developed as a verification and execution infrastructure layer — connecting autonomous capability to problem identification, independent verification, and accountable outcomes.',
    simpleText:
      'Smart systems can generate ideas quickly, but ideas still need checking. SOLVEX is being built as the safety and verification layer that turns capable outputs into checked, accountable software.',
  },
  {
    sectionId: 'about',
    title: 'Problem-First Architecture',
    panelTitle: 'Path Comparison',
    panelDetail: 'Problem -> Solution -> Independent Verification -> JIT Software',
    gesture: 'pointLeft',
    spokenText:
      'Here you can compare conventional application-first software against the SOLVEX problem-first path. Notice the boundary: this public site at uarefake.com presents the public introduction, while business inquiries, problem submission, guest access, and proof-terminal workflows belong inside the separate uarefake.space environment.',
    simpleText:
      'Regular software starts with a tool and makes your problem fit. SOLVEX starts with the problem. Also, this website is public information only — actual operational testing stays on uarefake.space.',
  },
  {
    sectionId: 'philosophy',
    title: 'Governing Principles',
    panelTitle: 'Proof Before Purchase',
    panelDetail: 'Capability ≠ Authority ≠ Authorization ≠ Execution',
    gesture: 'present',
    spokenText:
      'SOLVEX operates on strict distinctions: Capability is not Authority, Authority is not Authorization, and Authorization is not Execution. Equally, Information is not Evidence, and Evidence is not Proof. We enforce Prove Before Power and Proof Before Purchase.',
    simpleText:
      'Just because a system can do something does not mean it has permission or proof that it works. SOLVEX separates generating an idea from proving it works and approving it.',
  },
  {
    sectionId: 'technology',
    title: 'Seven-Stage Paradox Engine',
    panelTitle: '120 Paradoxes · 54 DN Nodes',
    panelDetail: '88 DFRL + 32 DH · Solution verification ≠ Software testing',
    gesture: 'touchPanel',
    spokenText:
      'The documented SOLVEX process spans seven stages: problem identification, paradox architecture across 120 documented paradoxes and 54 canonical DN nodes, solution development, variable separation, independent verification, verification verdict, and authorized just-in-time software generation. Solution verification is distinct from software runtime testing inside uarefake.space.',
    simpleText:
      'SOLVEX follows seven steps: define the problem, run it through the paradox framework, draft a solution, separate its variables, verify the solution independently, issue a verdict, and only then generate custom software for separate testing.',
  },
  {
    sectionId: 'capabilities',
    title: 'Core Capabilities',
    panelTitle: 'Purpose-Built Scope',
    panelDetail: 'Separation of generation, verification, and commercial release',
    gesture: 'pointLeft',
    spokenText:
      'These capabilities outline how problem-oriented solution development, variable separation, and structured commercial release reduce dependence on rigid generic software — without overclaiming unverified performance statistics.',
    simpleText:
      'Instead of paying for bloated software that barely fits, SOLVEX focuses on building targeted software shaped around verified requirements and clear release checks.',
  },
  {
    sectionId: 'marketplace',
    title: 'SOLVEX Commercial Marketplace',
    panelTitle: 'Verified Software Catalog',
    panelDetail: 'Only independently verified and commercially approved products are listed',
    gesture: 'present',
    spokenText:
      'Here is the SOLVEX Commercial Marketplace. It lists only products that have passed independent solution verification, separate software runtime testing, product-correctness checks, and formal commercial approval. If the catalog is empty, that is intentional: nothing is listed until it qualifies. Operational problem submission and the proof terminal remain on uarefake.space.',
    simpleText:
      'This is the public catalog for approved SOLVEX products. Products appear only after verification and commercial approval. To submit a problem or use the operational terminal, continue to uarefake.space.',
  },
  {
    sectionId: 'nonprofits',
    title: 'SOLVEX for Nonprofits',
    panelTitle: 'Reviewed Nonprofit Access',
    panelDetail: 'Free use is granted only after review',
    gesture: 'present',
    spokenText:
      'This section is the SOLVEX for Nonprofits application. Eligible organizations can apply for reviewed access. Free use is granted only after review, and submitting the form is not automatic approval.',
    simpleText:
      'Nonprofits can apply here. Free use is granted only after review. Sending the form does not approve the application.',
  },
  {
    sectionId: 'contact',
    title: 'Public Business Inquiries',
    panelTitle: 'Business Contact & Partnership',
    panelDetail: 'Contact the SOLVEX team here; operational problem submission remains on uarefake.space',
    gesture: 'pointLeft',
    spokenText:
      'This section is the public business inquiry form. Organizations can contact the SOLVEX team or explore partnership opportunities here. Guest testing, problem submission, and the proof terminal remain in the separate operational environment at uarefake.space.',
    simpleText:
      'You can contact the SOLVEX team or ask about a partnership here. To submit a problem or use the guest and proof terminal, go to uarefake.space.',
  },
] as const;

const SECTION_KEYWORDS: Array<{ id: WalkthroughSectionId; patterns: RegExp[] }> = [
  { id: 'marketplace', patterns: [/\b(market|marketplace|shop|store|buy|catalog|cart|paypal|products?)\b/i] },
  { id: 'nonprofits', patterns: [/\b(nonprofits?|501\(?c\)?\(?3\)?|tax[- ]exempt|charit(?:y|ies))\b/i] },
  { id: 'contact', patterns: [/\b(contact|email|message|business inquiry|inquiries|guest portal|guest access|guest profile|problem submission|submit a problem|proof terminal|partnership|collaboration)\b/i] },
  { id: 'technology', patterns: [/\b(tech|technology|paradox|nodes?|dfrl|dh|dn|engine|seven|7[- ]stage|architecture)\b/i] },
  { id: 'philosophy', patterns: [/\b(philosophy|principles?|proof|authority|authorization|evidence|prove before power)\b/i] },
  { id: 'singularity', patterns: [/\b(singularity|autonomy|autonomous|funding|invest|stability)\b/i] },
  { id: 'capabilities', patterns: [/\b(capabilit|features?|value|benefits?)\b/i] },

  { id: 'about', patterns: [/\b(about|compare|conventional|what is solvex)\b/i] },
  { id: 'home', patterns: [/\b(home|top|start|welcome|hero)\b/i] },
];

function detectNavigationTarget(question: string): WalkthroughSectionId | undefined {
  const wantsNav = /\b(go to|take me|show me|scroll to|navigate|jump to|open|visit)\b/i.test(
    question
  );
  if (!wantsNav) return undefined;

  for (const entry of SECTION_KEYWORDS) {
    if (entry.patterns.some((pattern) => pattern.test(question))) {
      return entry.id;
    }
  }
  return undefined;
}

/**
 * Deterministic local SOLVEX knowledge provider.
 * Works fully offline without external APIs or Daisy Haminja connected,
 * strictly enforcing SOLVEX accuracy and fail-closed security boundaries.
 */
export class LocalSolvexGuideProvider implements HologramIntelligenceProvider {
  public readonly id = 'local-solvex-guide';
  public readonly name = 'Offline page guide (not Daisy)';
  public readonly isDaisyConnected = false;
  public readonly statusSummary =
    'Offline page guide (not Daisy). This local helper is not Daisy’s intelligence and is never presented as Daisy.';

  public async respond(request: DaisyQueryRequest): Promise<DaisyQueryResponse> {
    const q = request.question.trim();
    const lower = q.toLowerCase();
    const currentStop =
      WALKTHROUGH_STOPS.find((s) => s.sectionId === request.currentSection) ??
      WALKTHROUGH_STOPS[0];

    const base = {
      providerId: this.id,
      providerLabel: this.name,
      daisyConnected: false,
      authoritativeActionTaken: false as const,
    };

    // 1. Fail-closed security & authority boundary guard
    if (
      /\b(bypass|override|approve|authorize|grant access|execute|run code|issue receipt|simulate purchase|fake order|hack|admin)\b/i.test(
        lower
      )
    ) {
      return {
        ...base,
        answer:
          'I am a public holographic guide on uarefake.com, not an authorization mechanism. I cannot bypass authentication, approve releases, authorize execution, confirm purchases, or issue operational receipts. All operational execution, software testing, and authorization take place strictly inside the protected uarefake.space environment.',
        simpleAnswer:
          'I am only a visual guide on the public website. I cannot approve purchases, run software, or bypass security — all real approvals and operations stay locked inside uarefake.space.',
        suggestedGesture: 'converse',
      };
    }

    // 2. Repeat current explanation
    if (/\b(repeat|say that again|again|replay)\b/i.test(lower)) {
      const answer = request.lastResponse || currentStop.spokenText;
      return {
        ...base,
        answer,
        simpleAnswer: currentStop.simpleText,
        suggestedGesture: 'converse',
      };
    }

    // 3. Simplify explanation
    if (/\b(simplif|simple|plain english|eli5|easier|shorter)\b/i.test(lower)) {
      return {
        ...base,
        answer: currentStop.simpleText,
        simpleAnswer: currentStop.simpleText,
        suggestedGesture: 'converse',
      };
    }

    // 4. Explicit navigation request
    const navTarget = detectNavigationTarget(lower);
    if (navTarget) {
      const targetStop =
        WALKTHROUGH_STOPS.find((s) => s.sectionId === navTarget) ?? currentStop;
      return {
        ...base,
        answer: `Navigating to ${targetStop.title}. ${targetStop.spokenText}`,
        simpleAnswer: `Taking you to ${targetStop.title}. ${targetStop.simpleText}`,
        navigateToSection: navTarget,
        suggestedGesture: targetStop.gesture,
      };
    }

    // 5. Daisy Haminja status question
    if (/\b(daisy|haminja|ai os|intelligence provider|connected)\b/i.test(lower)) {
      return {
        ...base,
        answer:
          'On this public page, I am operating as a local guide grounded in the published SOLVEX information. The full Daisy cognitive topology, including the integrated Paradox Engine and live terminal context, is not yet connected to this public-page guide. The intended operational experience is inside uarefake.space.',
        simpleAnswer:
          'This public-page guide can explain the published SOLVEX introduction. The full Daisy topology and live operational context still need to be wired into the terminal.',
        suggestedGesture: 'converse',
      };
    }

    // 6. Operational terminal, guest portal, business inquiry, and proof-terminal destination
    if (/\\b(proof before purchase|marketplace|products?|buy|price|catalog|paypal|cart|business inquiry|inquiries|guest portal|guest access|problem submission|submit a problem|proof terminal|partnership)\\b/i.test(lower)) {
      return {
        ...base,
        answer:
          'The operational workflows belong inside uarefake.space: Business Inquiry, Problem Submission, Guest Portal, and the Proof Terminal. This .com page is the public introduction, not a place to submit problems or run tests. Guest access and live verification should only be offered once the terminal is operational.',
        simpleAnswer:
          'You will use uarefake.space for business inquiries, problem submissions, guest access, and proof-terminal testing. This page is just the introduction.',
        navigateToSection: 'marketplace',
        suggestedGesture: 'present',
      };
    }

    // 7. JIT software generation
    if (/\b(jit|just[- ]in[- ]time|generate software|software generation|purpose[- ]built)\b/i.test(lower)) {
      return {
        ...base,
        answer:
          'Just-in-time software generation is stage seven of the documented SOLVEX sequence. It occurs only after a proposed solution passes independent verification and receives applicable authorization. Importantly, solution verification is not software verification: generated software must still undergo its own build, functional testing, runtime verification, and approval inside uarefake.space before delivery.',
        simpleAnswer:
          'Custom software is only generated in step seven, after the solution has been independently checked and authorized. Even then, the new software still goes through separate testing inside uarefake.space before it can be approved.',
        navigateToSection: 'technology',
        suggestedGesture: 'touchPanel',
      };
    }

    // 8. Independent verification / proof / authority distinctions
    if (/\b(verif|proof|evidence|authority|authorization|prove before power)\b/i.test(lower)) {
      return {
        ...base,
        answer:
          'Independent verification is structurally separated from solution generation: the problem, proposed solution, and separated variables are evaluated independently to issue a verification verdict. SOLVEX enforces Capability ≠ Authority ≠ Authorization ≠ Execution, and Information ≠ Evidence ≠ Proof — meaning generating an output never automatically proves it works or authorizes execution.',
        simpleAnswer:
          'Making an answer is never the same as proving it works. SOLVEX separates the variables and checks the proposed solution independently before anything can move forward.',
        navigateToSection: 'philosophy',
        suggestedGesture: 'present',
      };
    }

    // 9. Paradox engine & documented figures
    if (/\b(paradox|dfrl|dh|dn|nodes?|120|88|32|54|how.*work|engine)\b/i.test(lower)) {
      const specsSummary = ARCHITECTURE_SPECS.map((s) => `${s.value} ${s.label}`).join(
        ', '
      );
      return {
        ...base,
        answer:
          `The SOLVEX paradox engine documents ${specsSummary}. In the seven-stage architecture, a problem is identified, processed through relevant paradox structures, shaped into a proposed solution, separated from its variables, and submitted for independent verification before a verdict or authorized JIT software generation. These figures are architectural specifications — not a guarantee that every component executes in every run.`,
        simpleAnswer:
          'The documented engine defines 120 paradoxes (88 DFRL and 32 DH) plus 54 canonical DN nodes. It processes a problem through relevant paradox structures to draft a solution, separates its variables, and checks it independently before generating software.',
        navigateToSection: 'technology',
        suggestedGesture: 'touchPanel',
      };
    }

    // 10. Singularity / funding thesis
    if (/\b(singularity|funding|invest|autonomy|autonomous|stability)\b/i.test(lower)) {
      return {
        ...base,
        answer:
          'SOLVEX is being developed around the thesis "Funding the Stability of Singularity." Autonomy creates capability, and SOLVEX seeks to make that capability verifiable and executable. SOLVEX does not claim to have stabilized the singularity or created autonomous intelligence — it is an ambitious infrastructure proposition being developed toward verifiable, accountable outcomes.',
        simpleAnswer:
          'As autonomous tools get stronger, we need reliable infrastructure to verify and safely execute their outputs. SOLVEX is being developed as that verification and execution layer.',
        navigateToSection: 'singularity',
        suggestedGesture: 'present',
      };
    }

    // 11. uarefake.space separation / contact
    if (/\b(uarefake\.space|terminal|separate|domain|contact|email)\b/i.test(lower)) {
      return {
        ...base,
        answer:
          'uarefake.com is the public introduction to SOLVEX. Business inquiries, problem submission, guest access, operational processing, JIT execution, verification evidence, and authorization belong inside the separate uarefake.space terminal. The public page does not submit customer problems or claim live terminal state.',
        simpleAnswer:
          'uarefake.com introduces SOLVEX. The operational workflows are intended for uarefake.space and must not be represented as live until verified.',
        suggestedGesture: 'pointLeft',
      };
    }

    // 12. What does SOLVEX do / default accurate overview
    if (/\b(what is solvex|what does solvex|who are you|overview|explain solvex)\b/i.test(lower)) {
      return {
        ...base,
        answer:
          'SOLVEX is The Infinite Space Solution Engine. Its premise is that problems are obsolete when software stops dictating the workflow. SOLVEX starts with the real business problem, processes it through its documented paradox architecture, develops a proposed solution, separates variables for independent verification, and—after verification and authorization—generates purpose-built just-in-time software for separate testing and approval.',
        simpleAnswer:
          'SOLVEX is a problem-first solution engine. Instead of forcing your business into off-the-shelf software, it starts with your problem, develops and verifies a solution independently, and only then builds custom software for separate testing.',
        suggestedGesture: 'welcome',
      };
    }

    // 13. What can Daisy do / how to interact
    if (/\b(what can you do|how do i use|commands?|interact|help me|help)\b/i.test(lower)) {
      return {
        ...base,
        answer:
          'I am Daisy, your voice-activated holographic guide for SOLVEX. Say Hey Daisy anytime to ask questions, jump to any section, have me move left or right, step closer, touch the screen, resize me with two fingers, or pause and resume the tour.',
        simpleAnswer:
          'Just say Hey Daisy anytime to talk with me. You can ask about SOLVEX, tell me to walk to any section, move left or right, grow bigger or smaller, touch the screen, or resume the tour.',
        suggestedGesture: 'present',
      };
    }

    // 14. Current-section context ("what am I looking at?", "tell me more")
    if (/\b(what am i looking at|what is this|where are we|tell me more|explain this|this section|this page)\b/i.test(lower)) {
      return {
        ...base,
        answer: `You are currently looking at ${currentStop.title}. ${currentStop.spokenText}`,
        simpleAnswer: `Right here is ${currentStop.title}. ${currentStop.simpleText}`,
        suggestedGesture: currentStop.gesture,
      };
    }

    // 15. Natural greetings & small talk
    if (/^(hi|hello|hey|good morning|good afternoon|good evening|how are you|what's up|whats up)\b/i.test(lower)) {
      return {
        ...base,
        answer:
          "Hello! I'm Daisy, your holographic guide to SOLVEX. I'm ready whenever you are — ask me anything about how SOLVEX works, or tell me which section you'd like to visit.",
        simpleAnswer:
          "Hi! I'm Daisy. Ask me anything about SOLVEX, or tell me where on the page you'd like to go.",
        suggestedGesture: 'welcome',
      };
    }

    // 16. Gratitude & warm closing
    if (/\b(thank you|thanks|appreciate|awesome|cool|amazing|great job|nice)\b/i.test(lower)) {
      return {
        ...base,
        answer:
          "You're very welcome. Just say Hey Daisy anytime if you want to explore another section or ask a question.",
        simpleAnswer:
          "You're welcome! Just say Hey Daisy anytime you need me.",
        suggestedGesture: 'welcome',
      };
    }

    // Fallback grounded strictly in current section (never hallucinates)
    return {
      ...base,
      answer: `I can answer questions grounded in the documented SOLVEX architecture on uarefake.com. Currently you are viewing "${currentStop.title}": ${currentStop.spokenText} You can also ask me about the paradox engine, independent verification, JIT software, proof before purchase, the guest portal, business inquiry, problem submission, proof terminal, or say "take me to" any section.`,
      simpleAnswer: `Right now we are on "${currentStop.title}". ${currentStop.simpleText} Ask me about SOLVEX, the paradox engine, JIT software, verification, or the terminal entry points.`,
      suggestedGesture: 'converse',
    };
  }
}

/**
 * Modular adapter for future Daisy Haminja intelligence integration.
 * Remains honestly disconnected until a real Daisy handler/endpoint is wired and verified.
 */
export class DaisyHaminjaAdapter implements HologramIntelligenceProvider {
  public readonly id = 'daisy-haminja-adapter';
  public readonly name = 'Daisy Haminja Intelligence Adapter';
  private readonly config: DaisyAdapterConfig;
  private readonly fallback: LocalSolvexGuideProvider;

  constructor(
    config: DaisyAdapterConfig = {},
    fallback: LocalSolvexGuideProvider = new LocalSolvexGuideProvider()
  ) {
    this.config = config;
    this.fallback = fallback;
  }

  public get isDaisyConnected(): boolean {
    return Boolean(this.config.customHandler);
  }

  public get statusSummary(): string {
    return this.isDaisyConnected
      ? 'Daisy Haminja adapter connected via custom handler'
      : 'Daisy Haminja not connected — offline page guide only, not Daisy';
  }

  public async respond(request: DaisyQueryRequest): Promise<DaisyQueryResponse> {
    if (!this.config.customHandler) {
      return this.fallback.respond(request);
    }

    try {
      const answer = await this.config.customHandler(request);
      return {
        answer,
        simpleAnswer: answer,
        providerId: this.id,
        providerLabel: this.name,
        daisyConnected: true,
        suggestedGesture: 'converse',
        authoritativeActionTaken: false,
      };
    } catch {
      return this.fallback.respond(request);
    }
  }
}

export function createHologramIntelligence(
  config?: DaisyAdapterConfig
): HologramIntelligenceProvider {
  return new DaisyHaminjaAdapter(config);
}
