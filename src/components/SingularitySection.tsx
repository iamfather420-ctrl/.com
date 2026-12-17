import { ArrowDown, ArrowRight } from 'lucide-react';
import {
  SINGULARITY_PRINCIPLES,
  SINGULARITY_STAGES,
} from '../data/solvexContent';

export function SingularitySection() {
  return (
    <section
      id="singularity"
      aria-labelledby="singularity-heading"
      className="relative isolate border-t border-white/10 bg-[#05070B]/48 py-24 sm:py-32"
    >
      {/* Subtle architectural top divider */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-px bg-gradient-to-r from-transparent via-cyan-400/50 to-transparent"
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Top Thesis Header & Editorial Framing */}
        <div className="grid gap-10 rounded-xl border border-white/12 bg-[#06090F]/82 p-6 backdrop-blur-md sm:p-10 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-7">
            <p className="font-mono text-xs font-medium tracking-[0.2em] text-cyan-400">
              INFRASTRUCTURE THESIS · EMERGING AUTONOMOUS FUTURE
            </p>
            <h2
              id="singularity-heading"
              className="mt-4 font-display text-[clamp(2rem,4vw,3.5rem)] font-bold leading-[1.08] tracking-tight text-white"
            >
              FUNDING THE STABILITY OF SINGULARITY.
            </h2>
            <p className="mt-5 font-display text-xl font-medium leading-8 tracking-tight text-slate-200 sm:text-2xl">
              Autonomy is accelerating. The infrastructure for dependable outcomes
              must evolve with it.
            </p>
          </div>

          <div className="space-y-4 text-base leading-7 text-slate-200 lg:col-span-5 lg:pt-2">
            <p>
              The world is moving toward increasingly autonomous systems.
              Intelligence is advancing. Automation is expanding. Systems are
              becoming capable of handling increasingly complex tasks.
            </p>
            <p className="font-medium text-white">
              But capability alone does not establish correctness.
            </p>
            <p>
              Autonomy without appropriate authority creates exposure. Execution
              without verification creates uncertainty. Information without
              evidence is not proof.
            </p>
            <p>
              The next challenge is not simply making autonomous systems more
              capable. It is establishing the infrastructure that allows their
              outputs to become verified, accountable, and executable real-world
              solutions. That is the problem SOLVEX is being developed to address.
            </p>
          </div>
        </div>

        {/* 6-Stage SOLVEX Connection Sequence */}
        <div
          data-daisy-target="singularity-stages"
          className="mt-12 rounded-xl border border-white/12 bg-[#080C12]/84 p-6 backdrop-blur-md sm:p-10"
        >
          <div className="flex flex-col gap-4 border-b border-white/10 pb-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-cyan-400">
                The SOLVEX Infrastructure Layer
              </p>
              <h3 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                Connecting autonomous capability to verified, accountable execution.
              </h3>
            </div>
            <p className="max-w-md text-xs leading-5 text-slate-400">
              SOLVEX is infrastructure being developed with this ambition. It
              does not claim to have created autonomous intelligence, stabilized
              the singularity, guaranteed autonomous system safety, or verified
              every possible solution.
            </p>
          </div>

          {/* 6-Step Visual Progression Grid */}
          <ol className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {SINGULARITY_STAGES.map((stage, idx) => (
              <li
                key={stage.number}
                className="relative flex flex-col justify-between rounded-lg border border-white/10 bg-[#0B1018] p-6 transition-colors duration-150 hover:border-cyan-500/40"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-xs font-semibold text-cyan-400 tabular-nums">
                      {stage.number}
                    </span>
                    <span className="text-xs text-slate-400">
                      {stage.layer}
                    </span>
                  </div>

                  <h4 className="mt-3 font-mono text-xs font-semibold tracking-[0.12em] text-white">
                    {stage.label}
                  </h4>

                  <p className="mt-3 text-sm leading-6 text-slate-300">
                    {stage.description}
                  </p>
                </div>

                {idx < SINGULARITY_STAGES.length - 1 && (
                  <div
                    aria-hidden="true"
                    className="mt-5 flex items-center gap-2 border-t border-white/8 pt-3 text-xs text-slate-500"
                  >
                    <span>Leads to stage {SINGULARITY_STAGES[idx + 1].number}</span>
                    <ArrowRight className="hidden h-3.5 w-3.5 text-cyan-500/70 sm:inline" />
                    <ArrowDown className="h-3.5 w-3.5 text-cyan-500/70 sm:hidden" />
                  </div>
                )}
                {idx === SINGULARITY_STAGES.length - 1 && (
                  <div className="mt-5 border-t border-white/8 pt-3 text-xs text-cyan-300/90">
                    Accountable operational record
                  </div>
                )}
              </li>
            ))}
          </ol>

          {/* Relationship Anchor Banner */}
          <div className="mt-8 rounded-lg border border-blue-500/30 bg-[#0A111E] px-6 py-6 sm:px-8">
            <div className="grid gap-4 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-5">
                <p className="font-mono text-sm font-semibold tracking-[0.12em] text-slate-300">
                  AUTONOMY CREATES CAPABILITY.
                </p>
              </div>
              <div className="lg:col-span-7">
                <p className="font-display text-lg font-semibold tracking-tight text-white sm:text-xl">
                  SOLVEX SEEKS TO MAKE THAT CAPABILITY VERIFIABLE AND EXECUTABLE.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Featured Principles Band */}
        <div className="mt-12">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-medium text-cyan-400">
                Governing Architectural Principles
              </p>
              <h3 className="mt-1.5 text-xl font-semibold tracking-tight text-white sm:text-2xl">
                Verification before execution. Evidence before commercial release.
              </h3>
            </div>
            <p className="max-w-md text-xs leading-5 text-slate-400">
              SOLVEX is designed around strict separation between generating
              candidates, proving validity, granting authorization, and releasing
              commercial offerings.
            </p>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {SINGULARITY_PRINCIPLES.map((principle) => (
              <div
                key={principle.statement}
                className="flex flex-col justify-between rounded-lg border border-white/10 bg-[#0A0E15] p-5"
              >
                <p className="font-display text-base font-semibold leading-6 text-white">
                  {principle.statement}
                </p>
                <p className="mt-3 border-t border-white/8 pt-3 text-xs leading-5 text-slate-400">
                  {principle.detail}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Investment-Level Closing Statement */}
        <div
          data-daisy-target="singularity-proposition"
          className="relative mt-14 overflow-hidden rounded-xl border border-cyan-500/30 bg-[#070B12] p-8 sm:p-12"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-blue-500/80 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-blue-600/10 blur-3xl"
          />

          <div className="relative max-w-4xl">
            <p className="font-mono text-xs font-medium tracking-[0.18em] text-cyan-400">
              THE INFRASTRUCTURE PROPOSITION
            </p>

            <h3 className="mt-5 font-display text-2xl font-bold leading-snug tracking-tight text-slate-300 sm:text-3xl">
              WE AREN&apos;T FUNDING THE ACCELERATION OF AUTONOMY.
            </h3>
            <p className="mt-3 font-display text-2xl font-bold leading-snug tracking-tight text-white sm:text-4xl">
              WE ARE FUNDING THE INFRASTRUCTURE REQUIRED TO MAKE ITS OUTCOMES
              DEPENDABLE.
            </p>

            <div className="mt-8 grid gap-3 rounded-lg border border-cyan-400/25 bg-[#0A111E] p-5 sm:grid-cols-[auto_1fr] sm:items-center">
              <div>
                <p className="font-mono text-xs font-semibold tracking-[0.16em] text-cyan-300">
                  STARTER FUNDING TARGET
                </p>
                <p className="mt-1 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                  $100,000,000
                </p>
              </div>
              <p className="text-sm leading-6 text-slate-300">
                Initial funding target to build, validate, and harden the infrastructure
                required for a post-agentic, autonomous, recursive, self-healing cognitive
                intelligence future—while preserving independent verification, explicit
                authorization, and accountable execution.
              </p>
            </div>

            <div className="mt-8 grid gap-6 border-t border-white/10 pt-8 sm:grid-cols-12 sm:items-end">
              <div className="space-y-3 text-base leading-7 text-slate-300 sm:col-span-8">
                <p>
                  SOLVEX is being developed with the ambition of becoming an
                  important solution-verification and execution infrastructure
                  layer for an increasingly autonomous economy—supported by a
                  documented architecture and demonstrable execution evidence as
                  it becomes available.
                </p>
                <p className="font-medium text-white">
                  This is an infrastructure proposition being developed toward
                  that discipline, not simply another software product and not a
                  guarantee of universal problem-solving or economy-wide impact.
                </p>
              </div>

              <div className="flex flex-wrap gap-3 sm:col-span-4 sm:justify-end">
                <a
                  href="#technology"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:border-cyan-400/50 hover:bg-white/10"
                >
                  Inspect Architecture
                </a>
                <a
                  href="#contact"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-blue-500"
                >
                  Business Inquiries
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
