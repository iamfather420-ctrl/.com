export interface EngineStep {
  number: string;
  title: string;
  summary: string;
  detail: string;
  boundary: string;
}

export interface PhilosophyPrinciple {
  title: string;
  statement: string;
  rationale: string;
}

export interface DistinctionTerm {
  term: string;
  meaning: string;
  whyItMatters: string;
}

export interface CapabilityItem {
  index: string;
  title: string;
  description: string;
  businessValue: string;
  featured?: boolean;
}

export const ENGINE_STEPS: EngineStep[] = [
  {
    number: '01',
    title: 'Problem identification',
    summary: 'Identify the actual problem, constraints, requirements, and desired result.',
    detail:
      'Every engagement starts by defining the concrete problem space rather than selecting a software vendor or feature checklist. Constraints, operational boundaries, and required outcomes are established before any solution architecture is proposed.',
    boundary: 'Defines scope and success conditions; produces no unverified software assumptions.',
  },
  {
    number: '02',
    title: 'Paradox architecture',
    summary: 'Process the problem through the documented SOLVEX paradox architecture.',
    detail:
      'The identified problem is structured across relevant paradox frameworks within the documented SOLVEX paradox architecture to surface hidden contradictions, boundary failures, and structural dependencies that conventional software specifications miss.',
    boundary: 'Only paradoxes relevant to the problem are engaged; not every component executes in every run.',
  },
  {
    number: '03',
    title: 'Solution development',
    summary: 'Develop a proposed solution around the actual problem.',
    detail:
      'Rather than bending an organization’s process to fit an off-the-shelf application, SOLVEX develops a proposed solution shaped directly around the actual problem, its constraints, and its desired result.',
    boundary: 'A proposed solution is strictly a candidate—generation does not establish validity.',
  },
  {
    number: '04',
    title: 'Variable separation',
    summary: 'Separate the proposed solution from the variables required for implementation and verification.',
    detail:
      'Core solution logic is isolated from runtime parameters, domain inputs, and verification variables. Separating logic from variables enables independent inspection without hidden coupling or hardcoded assumptions.',
    boundary: 'Prepares clean, auditable inputs for independent solution verification outside the generation path.',
  },
  {
    number: '05',
    title: 'Independent verification',
    summary: 'Submit the relevant problem, proposed solution, and variables to the independent verification process.',
    detail:
      'The problem definition, proposed solution, and separated variables are evaluated through an independent verification process. Solution generation never grades its own output.',
    boundary: 'Enforces structural separation between developing a candidate solution and verifying whether it satisfies conditions.',
  },
  {
    number: '06',
    title: 'Verification verdict',
    summary: 'Determine whether the proposed solution satisfies the required conditions.',
    detail:
      'Independent verification yields a verdict on whether the proposed solution satisfies the defined constraints and desired result. If required conditions are not met, the candidate does not advance to JIT software generation.',
    boundary: 'Verifies the proposed solution only—a passing solution verdict does not verify or approve generated software.',
  },
  {
    number: '07',
    title: 'JIT software generation',
    summary: 'Following successful solution verification and applicable authorization, generate purpose-built just-in-time software to implement the verified solution.',
    detail:
      'Only after the proposed solution passes independent verification and receives applicable authorization is purpose-built just-in-time software generated to implement that verified solution. Solution verification and software verification are distinct: generated software must still undergo its own build, functional testing, runtime verification, independent assessment, and approval before delivery.',
    boundary: 'Generated software is not automatically production-ready; execution, software testing, runtime evidence, and approval occur separately inside uarefake.space.',
  },
];

export const CORE_PRINCIPLES: PhilosophyPrinciple[] = [
  {
    title: 'PROBLEMS ARE OBSOLETE.',
    statement: 'Problems are no longer forced to survive inside mismatched software boundaries.',
    rationale:
      'Conventional software models treat existing tools as fixed and business problems as flexible. SOLVEX inverts that premise so the architecture conforms to the problem.',
  },
  {
    title: 'The problem determines the solution.',
    statement: 'Requirements come before architecture, not after product selection.',
    rationale:
      'Starting from an existing product catalog restricts what can be solved. Defining the problem first ensures every structural decision traces directly back to operational necessity.',
  },
  {
    title: 'Software serves the solution.',
    statement: 'Software is the implementation layer, never the starting point.',
    rationale:
      'Organizations rarely need more generic applications—they need reliable resolution of specific problems. Purpose-built software exists solely to enact a verified solution.',
  },
  {
    title: 'Generation is not verification.',
    statement: 'Producing a candidate solution proves only that an output was generated.',
    rationale:
      'Treating generated output as automatically valid introduces hidden operational risk. SOLVEX mandates independent verification before any solution earns execution authority.',
  },
  {
    title: 'PROVE BEFORE POWER.',
    statement: 'Capability must demonstrate validity before it is granted operational force.',
    rationale:
      'Systems that execute first and validate later create preventable failures. Verification precedes implementation and operational release at every boundary.',
  },
  {
    title: 'PROOF BEFORE PURCHASE.',
    statement: 'Commercial availability follows structured verification and formal approval.',
    rationale:
      'Only approved products and verified commercial offerings are released into the SOLVEX marketplace. Buyers should never absorb the cost of unverified claims.',
  },
];

export const AUTHORITY_CHAIN: DistinctionTerm[] = [
  {
    term: 'Capability',
    meaning: 'What an engine, architecture, or component is structurally designed to perform.',
    whyItMatters:
      'Documented capability defines potential scope—it never implies permission to act or confirmation that a run occurred.',
  },
  {
    term: 'Authority',
    meaning: 'The governance standing or institutional right to grant operational decisions.',
    whyItMatters:
      'Separating technical capability from governance authority prevents systems from self-approving high-impact actions.',
  },
  {
    term: 'Authorization',
    meaning: 'An explicit, scoped grant allowing a specific verified solution or action to proceed.',
    whyItMatters:
      'Even with authority and capability present, a concrete action still requires explicit authorization for the specific context.',
  },
  {
    term: 'Execution',
    meaning: 'The actual controlled performance of an authorized action inside the protected operational environment.',
    whyItMatters:
      'Execution is an observable event with boundaries—not something implied by architectural descriptions on a public website.',
  },
];

export const PROOF_CHAIN: DistinctionTerm[] = [
  {
    term: 'Information',
    meaning: 'Statements, outputs, specifications, or descriptions that convey context.',
    whyItMatters:
      'Information helps stakeholders understand a system or proposal, but raw information alone does not establish truth or compliance.',
  },
  {
    term: 'Evidence',
    meaning: 'Structured records, separated variables, and test artifacts produced during inspection.',
    whyItMatters:
      'Evidence narrows uncertainty by grounding claims in inspectable material, yet partial evidence still requires evaluation against all criteria.',
  },
  {
    term: 'Proof',
    meaning: 'Independent verification demonstrating that a proposed solution satisfies the defined conditions.',
    whyItMatters:
      'Proof is the threshold required before granting operational power or releasing a commercial product—never substituted by marketing assertions.',
  },
];

export const ARCHITECTURE_SPECS = [
  {
    id: 'total-paradoxes',
    value: 120,
    label: 'Documented Paradoxes',
    detail: 'Total documented paradox structures across DFRL and DH families.',
  },
  {
    id: 'dfrl-paradoxes',
    value: 88,
    label: 'DFRL Paradoxes',
    detail: 'Documented DFRL paradox specifications within the 120-paradox set.',
  },
  {
    id: 'dh-paradoxes',
    value: 32,
    label: 'DH Paradoxes',
    detail: 'Documented DH paradox specifications complementing the DFRL set.',
  },
  {
    id: 'canonical-nodes',
    value: 54,
    label: 'Canonical DN Nodes',
    detail: 'Documented canonical DN structural nodes defined in the engine architecture.',
  },
] as const;

export const CAPABILITIES: CapabilityItem[] = [
  {
    index: '01',
    title: 'Problem-oriented solution development',
    description:
      'Architectures begin with the organization’s real operational constraints, objectives, and boundary conditions rather than adapting workflows to pre-packaged templates.',
    businessValue: 'Eliminates costly workarounds caused by forcing unique requirements into rigid legacy tools.',
    featured: true,
  },
  {
    index: '02',
    title: 'Purpose-built software generation',
    description:
      'Following successful solution verification and applicable authorization, purpose-built software is generated to implement the verified solution without unrelated generic modules.',
    businessValue: 'Aligns generated software to a verified solution before separate functional testing, runtime verification, and release approval.',
    featured: true,
  },
  {
    index: '03',
    title: 'Just-in-time software creation',
    description:
      'Generates targeted just-in-time software around verified solutions as operational needs arise, subject to independent software testing and approval before delivery.',
    businessValue: 'Supports focused technical implementation without locking teams into multi-year generic suites or skipping software verification.',
  },
  {
    index: '04',
    title: 'Solutions designed around specific requirements',
    description:
      'Separates core solution logic from domain variables so every implementation respects exact business constraints and operational boundaries.',
    businessValue: 'Improves maintainability and clarity for technical leadership and engineering reviewers.',
  },
  {
    index: '05',
    title: 'Reduced dependence on predefined software limitations',
    description:
      'Moves organizations beyond catalog compromises where teams pay for unused features while still missing critical operational fit.',
    businessValue: 'Aligns technology expenditure with verified problem resolution.',
  },
  {
    index: '06',
    title: 'Separation of generation and verification',
    description:
      'Maintains a strict structural boundary between developing candidate solutions and independently verifying whether required conditions are met.',
    businessValue: 'Reduces operational risk by preventing unverified outputs from entering production unchecked.',
  },
  {
    index: '07',
    title: 'Structured commercial release',
    description:
      'Commercial offerings move through review and formal release discipline before appearing in the public marketplace.',
    businessValue: 'Gives commercial buyers transparent expectations around product readiness and availability.',
  },
  {
    index: '08',
    title: 'Approved software products and services',
    description:
      'Provides a unified commercial channel for approved purpose-built software, JIT offerings, and SOLVEX services as they become commercially available.',
    businessValue: 'Establishes one authoritative public storefront at uarefake.com, separate from operational terminals.',
  },
];

export interface SingularityStage {
  number: string;
  label: string;
  title: string;
  description: string;
  layer: 'Autonomous Input' | 'SOLVEX Infrastructure' | 'Verified Outcome';
}

export const SINGULARITY_STAGES: readonly SingularityStage[] = [
  {
    number: '01',
    label: 'AUTONOMOUS CAPABILITY',
    title: 'Autonomous capability',
    description:
      'Increasingly capable systems can identify, analyze, and develop potential solutions.',
    layer: 'Autonomous Input',
  },
  {
    number: '02',
    label: 'PROBLEM IDENTIFICATION',
    title: 'Problem identification',
    description:
      'Start with the actual problem, its constraints, and its desired outcome.',
    layer: 'SOLVEX Infrastructure',
  },
  {
    number: '03',
    label: 'SOLUTION DEVELOPMENT',
    title: 'Solution development',
    description:
      "Process the problem through SOLVEX's paradox architecture and develop a proposed solution.",
    layer: 'SOLVEX Infrastructure',
  },
  {
    number: '04',
    label: 'INDEPENDENT VERIFICATION',
    title: 'Independent verification',
    description:
      'Evaluate the proposed solution and its variables independently against the required conditions.',
    layer: 'SOLVEX Infrastructure',
  },
  {
    number: '05',
    label: 'PURPOSE-BUILT SOFTWARE GENERATION AND EXECUTION',
    title: 'Purpose-built software generation and execution',
    description:
      'Following successful solution verification and applicable authorization, generate purpose-built JIT software. Software must undergo its own required testing and approval before commercial release.',
    layer: 'Verified Outcome',
  },
  {
    number: '06',
    label: 'EVIDENCE AND ACCOUNTABILITY',
    title: 'Evidence and accountability',
    description:
      'Preserve execution records, verification evidence, and documented results establishing what actually occurred.',
    layer: 'Verified Outcome',
  },
] as const;

export const SINGULARITY_PRINCIPLES = [
  {
    statement: 'Capability ≠ Authority ≠ Authorization ≠ Execution.',
    detail: 'What a system can produce never substitutes for governance authority, explicit authorization, or controlled operational execution.',
  },
  {
    statement: 'Information ≠ Evidence ≠ Proof.',
    detail: 'Outputs and assertions provide information, but only independent evaluation against required conditions establishes proof.',
  },
  {
    statement: 'PROVE BEFORE POWER.',
    detail: 'Solutions must pass independent verification before earning operational authority, and generated software must pass its own testing before delivery.',
  },
  {
    statement: 'PROOF BEFORE PURCHASE.',
    detail: 'Commercial release follows structured verification, software testing, and documented approval rather than unverified claims.',
  },
] as const;

