import { useState } from 'react';
import { ARCHITECTURE_SPECS, ENGINE_STEPS } from '../data/solvexContent';

const CANONICAL_NODE_COUNT = 54;

export function ArchitectureSection() {
  const [selectedStepIndex, setSelectedStepIndex] = useState(0);
  const selectedStep = ENGINE_STEPS[selectedStepIndex];

  const dfrlRatio = (88 / 120) * 100;
  const dhRatio = (32 / 120) * 100;

  return (
    <section
      id="technology"
      aria-labelledby="technology-heading"
      className="relative bg-transparent py-24 sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="max-w-3xl rounded-xl border border-white/10 bg-[#06090F]/80 p-6 backdrop-blur-md sm:p-8">
          <p className="text-sm font-medium text-cyan-400">
            The Technology & Engine Architecture
          </p>
          <h2
            id="technology-heading"
            className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl"
          >
            From concrete problem to verified solution and authorized JIT software.
          </h2>
          <p className="mt-4 text-base leading-7 text-slate-200">
            SOLVEX does not search a catalog of pre-existing software to find a partial
            match. It follows a documented seven-stage sequence in which solution
            generation, independent solution verification, and post-verification JIT
            software generation remain structurally distinct.
          </p>
        </div>

        {/* Interactive 7-Step Engine Architecture Sequence */}
        <div className="mt-14 grid gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left Column: Complete 7-Step Selectable Sequence */}
          <ol
            data-daisy-target="technology-steps"
            className="space-y-2.5 rounded-xl p-1 lg:col-span-7"
          >
            {ENGINE_STEPS.map((step, index) => {
              const isSelected = index === selectedStepIndex;
              return (
                <li key={step.number}>
                  <button
                    type="button"
                    onClick={() => setSelectedStepIndex(index)}
                    aria-current={isSelected ? 'step' : undefined}
                    className={`group flex w-full items-start gap-4 rounded-lg border p-4 text-left transition-colors duration-150 ${
                      isSelected
                        ? 'border-cyan-400/60 bg-[#0D131D]/95 text-white'
                        : 'border-white/10 bg-[#090C12]/85 text-slate-300 hover:border-white/25 hover:bg-[#0D121B]/90'
                    }`}
                  >
                    <span
                      className={`mt-0.5 font-mono text-sm font-semibold tabular-nums ${
                        isSelected ? 'text-cyan-400' : 'text-slate-500 group-hover:text-slate-300'
                      }`}
                    >
                      {step.number}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-3">
                        <h3 className="text-base font-semibold text-white">
                          {step.title}
                        </h3>
                        <span className="text-xs text-slate-400 whitespace-nowrap shrink-0">
                          {index === 4 || index === 5
                            ? 'Verification gate'
                            : index === 6
                              ? 'Post-verification'
                              : 'Architecture stage'}
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm leading-6 text-slate-300">
                        {step.summary}
                      </p>
                    </div>
                  </button>
                </li>
              );
            })}
          </ol>

          {/* Right Column: Detailed Inspection Panel + Architectural Discipline Notice */}
          <div className="space-y-6 lg:col-span-5 lg:sticky lg:top-24">
            <div className="rounded-xl border border-white/12 bg-[#0B1018]/95 p-6 sm:p-8">
              <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
                <span className="font-mono text-sm font-semibold text-cyan-400 tabular-nums">
                  Stage {selectedStep.number} of 07
                </span>
                <span className="text-xs text-slate-400">
                  Documented Process Boundary
                </span>
              </div>

              <h3 className="mt-5 text-2xl font-semibold tracking-tight text-white">
                {selectedStep.title}
              </h3>
              <p className="mt-3 text-sm leading-6 text-slate-200">
                {selectedStep.detail}
              </p>

              <div className="mt-6 rounded-lg border border-white/10 bg-[#06080D] p-4">
                <p className="text-xs font-semibold text-slate-400">
                  Architectural Boundary
                </p>
                <p className="mt-1.5 text-sm leading-6 text-slate-300">
                  {selectedStep.boundary}
                </p>
              </div>

              <div className="mt-6 flex items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    setSelectedStepIndex((prev) =>
                      prev === 0 ? ENGINE_STEPS.length - 1 : prev - 1
                    )
                  }
                  className="min-h-[40px] rounded-md border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-slate-200 whitespace-nowrap shrink-0 transition-colors hover:bg-white/10"
                >
                  Previous Stage
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedStepIndex((prev) =>
                      prev === ENGINE_STEPS.length - 1 ? 0 : prev + 1
                    )
                  }
                  className="min-h-[40px] rounded-md bg-blue-600 px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-blue-500"
                >
                  Next Stage
                </button>
              </div>
            </div>

            {/* Mandatory Verification & Separation Clarification */}
            <div className="rounded-xl border border-white/10 bg-[#0A0D13]/95 p-6">
              <h4 className="text-sm font-semibold text-white">
                Solution Verification vs. Software Verification
              </h4>
              <ul className="mt-3 space-y-2.5 text-sm leading-6 text-slate-300">
                <li>
                  A generated solution is not automatically a verified solution.
                </li>
                <li>
                  Solution verification and software verification are not the same thing.
                  A verified solution does not automatically mean generated JIT software
                  has been successfully built, functionally tested, runtime verified,
                  independently assessed, or approved for delivery.
                </li>
                <li>
                  Architectural capability is not proof of execution.
                </li>
                <li>
                  JIT software execution, testing, runtime evidence, operational
                  verification, and applicable approval processes take place exclusively
                  inside the separate protected environment at{' '}
                  <span className="font-mono text-cyan-300">uarefake.space</span>.
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Documented Architecture Specifications */}
        <div
          id="specifications"
          data-daisy-target="technology-specs"
          className="mt-20 rounded-xl border border-white/12 bg-[#090D14]/95 p-6 sm:p-10"
        >
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-cyan-400">
                Documented Architecture Specifications
              </p>
              <h3 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                Defined paradox structures and canonical DN nodes.
              </h3>
            </div>
            <p className="text-xs text-slate-400">
              Specification figures · Non-exhaustive execution scope
            </p>
          </div>

          {/* 4 Tabular Specification Counters */}
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {ARCHITECTURE_SPECS.map((spec) => (
              <div
                key={spec.id}
                className="rounded-lg border border-white/10 bg-[#0D121B] p-5"
              >
                <p className="font-mono text-4xl font-semibold tracking-tight text-white tabular-nums">
                  {spec.value}
                </p>
                <p className="mt-2 text-sm font-semibold text-cyan-300">
                  {spec.label}
                </p>
                <p className="mt-2 text-xs leading-5 text-slate-400">
                  {spec.detail}
                </p>
              </div>
            ))}
          </div>

          {/* Technical Visual Diagrams: Paradox Composition & 54 Canonical DN Lattice */}
          <div className="mt-8 grid gap-6 lg:grid-cols-12">
            {/* Paradox Split Diagram */}
            <div className="rounded-lg border border-white/10 bg-[#06090E] p-6 lg:col-span-6">
              <div className="flex items-baseline justify-between gap-4">
                <h4 className="text-sm font-semibold text-white">
                  Paradox Architecture Composition
                </h4>
                <span className="font-mono text-xs text-slate-400 tabular-nums">
                  88 DFRL + 32 DH = 120 Total
                </span>
              </div>

              <div
                className="mt-5 flex h-4 w-full overflow-hidden rounded-sm border border-white/10 bg-[#0B1018]"
                role="img"
                aria-label="88 DFRL paradoxes and 32 DH paradoxes comprising 120 documented paradoxes"
              >
                <div
                  style={{ width: `${dfrlRatio}%` }}
                  className="bg-blue-600 transition-all"
                  title="88 DFRL Paradoxes"
                />
                <div
                  style={{ width: `${dhRatio}%` }}
                  className="border-l border-[#050608] bg-cyan-500 transition-all"
                  title="32 DH Paradoxes"
                />
              </div>

              <div className="mt-4 grid grid-cols-2 gap-4 text-xs">
                <div className="flex items-center justify-between border-t border-white/10 pt-3">
                  <span className="text-slate-300">DFRL Paradoxes</span>
                  <span className="font-mono font-semibold text-blue-400 tabular-nums">
                    88 / 120
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-white/10 pt-3">
                  <span className="text-slate-300">DH Paradoxes</span>
                  <span className="font-mono font-semibold text-cyan-400 tabular-nums">
                    32 / 120
                  </span>
                </div>
              </div>
            </div>

            {/* 54 Canonical DN Nodes Structural Matrix */}
            <div className="rounded-lg border border-white/10 bg-[#06090E] p-6 lg:col-span-6">
              <div className="flex items-baseline justify-between gap-4">
                <h4 className="text-sm font-semibold text-white">
                  Canonical DN Node Topology
                </h4>
                <span className="font-mono text-xs text-slate-400 tabular-nums">
                  54 Canonical Nodes (9 × 6)
                </span>
              </div>

              <div
                className="mt-5 grid grid-cols-9 gap-2"
                role="img"
                aria-label="Visual matrix representing 54 canonical DN nodes arranged in 6 rows of 9"
              >
                {Array.from({ length: CANONICAL_NODE_COUNT }, (_, idx) => (
                  <div
                    key={idx}
                    className="flex h-6 items-center justify-center rounded-[3px] border border-cyan-500/25 bg-[#0D1520] font-mono text-[10px] text-slate-300 tabular-nums"
                  >
                    {String(idx + 1).padStart(2, '0')}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Mandatory Architectural Specification Scope Statement */}
          <div className="mt-8 border-t border-white/10 pt-6 text-sm leading-6 text-slate-300">
            <strong className="font-semibold text-white">
              Scope of architectural figures:
            </strong>{' '}
            These figures describe documented architectural specifications only. They do
            not guarantee that every paradox or canonical DN node executes during every
            run, nor do they establish that every conceivable problem has already been
            solved.
          </div>
        </div>
      </div>
    </section>
  );
}
