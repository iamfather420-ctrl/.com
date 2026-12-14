import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  AUTHORITY_CHAIN,
  CORE_PRINCIPLES,
  PROOF_CHAIN,
} from '../data/solvexContent';

type DistinctionTab = 'authority' | 'proof';

export function PhilosophySection() {
  const [activeTab, setActiveTab] = useState<DistinctionTab>('authority');

  const activeChain = activeTab === 'authority' ? AUTHORITY_CHAIN : PROOF_CHAIN;

  return (
    <section
      id="philosophy"
      aria-labelledby="philosophy-heading"
      className="relative border-t border-white/10 bg-[#07090D]/45 py-24 sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="max-w-3xl rounded-xl border border-white/10 bg-[#06090F]/82 p-6 backdrop-blur-md sm:p-8">
          <p className="text-sm font-medium text-cyan-400">
            The SOLVEX Philosophy
          </p>
          <h2
            id="philosophy-heading"
            className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl"
          >
            Architectural boundaries that govern every solution.
          </h2>
          <p className="mt-4 text-base leading-7 text-slate-200">
            SOLVEX is built on strict structural distinctions. These principles are not
            slogans—they define how problems are approached, how candidate solutions are
            verified, and why commercial release never outruns proof.
          </p>
        </div>

        {/* Six Core Principles Grid */}
        <div
          data-daisy-target="philosophy-principles"
          className="mt-12 grid gap-6 rounded-xl p-1 md:grid-cols-2 lg:grid-cols-3"
        >
          {CORE_PRINCIPLES.map((principle, index) => (
            <article
              key={principle.title}
              className="flex flex-col justify-between rounded-lg border border-white/12 bg-[#0C1017]/84 p-6 backdrop-blur-md transition-colors duration-150 hover:border-cyan-500/40"
            >
              <div>
                <p className="font-mono text-xs text-slate-400 tabular-nums">
                  {String(index + 1).padStart(2, '0')}
                </p>
                <h3 className="mt-3 text-lg font-semibold tracking-tight text-white">
                  {principle.title}
                </h3>
                <p className="mt-2.5 text-sm font-medium leading-6 text-cyan-200/90">
                  {principle.statement}
                </p>
              </div>
              <p className="mt-5 border-t border-white/8 pt-4 text-sm leading-6 text-slate-400">
                {principle.rationale}
              </p>
            </article>
          ))}
        </div>

        {/* Architectural Distinctions Deep-Dive */}
        <div
          data-daisy-target="philosophy-distinctions"
          className="mt-16 rounded-xl border border-white/10 bg-[#0A0E14] p-6 sm:p-10"
        >
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-cyan-400">
                Foundational Architectural Distinctions
              </p>
              <h3 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                {activeTab === 'authority'
                  ? 'Capability ≠ Authority ≠ Authorization ≠ Execution'
                  : 'Information ≠ Evidence ≠ Proof'}
              </h3>
              <p className="mt-3 text-sm leading-6 text-slate-300">
                {activeTab === 'authority'
                  ? 'Conflating what a system can build with permission to run it creates unacceptable operational exposure. SOLVEX separates each layer explicitly.'
                  : 'Clear decision-making requires knowing the difference between an assertion, supporting artifacts, and verified proof against defined conditions.'}
              </p>
            </div>

            {/* Interactive Segmented Control */}
            <div
              role="tablist"
              aria-label="Architectural distinction chains"
              className="inline-flex rounded-lg border border-white/10 bg-[#050608] p-1 self-start lg:self-auto"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'authority'}
                onClick={() => setActiveTab('authority')}
                className={`min-h-[40px] rounded-md px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 ${
                  activeTab === 'authority'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Authority & Execution
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'proof'}
                onClick={() => setActiveTab('proof')}
                className={`min-h-[40px] rounded-md px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 ${
                  activeTab === 'proof'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Evidence & Proof
              </button>
            </div>
          </div>

          {/* Progression Sequence Strip */}
          <div className="mt-8 flex flex-wrap items-center gap-3 border-y border-white/10 py-4 text-sm font-medium text-slate-200">
            {activeChain.map((item, idx) => (
              <div key={item.term} className="flex items-center gap-3">
                <span className="font-mono text-cyan-300">{item.term}</span>
                {idx < activeChain.length - 1 && (
                  <span className="inline-flex items-center gap-1 text-slate-500" aria-hidden="true">
                    <span>≠</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                )}
              </div>
            ))}
          </div>

          {/* Term Breakdown Cards */}
          <div
            className={`mt-8 grid gap-6 ${
              activeChain.length === 4 ? 'md:grid-cols-2 lg:grid-cols-4' : 'md:grid-cols-3'
            }`}
          >
            {activeChain.map((item, idx) => (
              <div
                key={item.term}
                className="flex flex-col justify-between rounded-lg border border-white/10 bg-[#0E131B] p-5"
              >
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <h4 className="text-base font-semibold text-white">{item.term}</h4>
                    <span className="font-mono text-xs text-slate-400 tabular-nums">
                      0{idx + 1}
                    </span>
                  </div>
                  <p className="mt-3 text-sm leading-6 text-slate-200">{item.meaning}</p>
                </div>
                <p className="mt-4 border-t border-white/8 pt-3 text-xs leading-5 text-slate-400">
                  {item.whyItMatters}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
