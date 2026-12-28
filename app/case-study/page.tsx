import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Venture Scout | Product case study', description: 'Product design, workflow, evidence and validation of an independent AI decision-support prototype.' }

const competencies = ['Product discovery & scoping', 'Requirements and acceptance criteria', 'AI governance & explainability', 'Risk-informed workflow design', 'Evaluation and prioritization']

export default function CaseStudy() {
  return <main className="mx-auto max-w-5xl px-5 py-10 md:px-8 md:py-16">
    <a href="/" className="text-sm font-semibold text-primary hover:underline">← Open the interactive demo</a>
    <header className="mt-7 border-b border-border pb-8">
      <p className="text-sm font-semibold text-primary">Independent product portfolio · Ivy Uduojie</p>
      <h1 className="mt-3 max-w-4xl text-4xl font-semibold tracking-tight md:text-5xl">Venture Scout: evidence-informed startup screening</h1>
      <p className="mt-4 max-w-3xl text-lg leading-relaxed text-muted-foreground">A working prototype exploring how innovation teams can assess a technology partner consistently without mistaking AI-generated analysis for formal approval.</p>
      <div className="mt-6 flex flex-wrap gap-2">{competencies.map(c => <span key={c} className="rounded-md border border-border bg-card px-3 py-1.5 text-sm">{c}</span>)}</div>
    </header>
    <section className="grid gap-5 py-8 md:grid-cols-2">
      <article className="rounded-lg border border-border bg-card p-6"><h2 className="text-xl font-semibold">Problem</h2><p className="mt-3 leading-relaxed">Early startup screening may depend on inconsistent summaries, incomplete evidence and separate handoffs. The product hypothesis is that a structured, evidence-aware workflow can make initial triage more consistent and transparent.</p></article>
      <article className="rounded-lg border border-border bg-card p-6"><h2 className="text-xl font-semibold">Target users</h2><p className="mt-3 leading-relaxed">Innovation and partnerships analysts need to identify relevant use cases and gaps. A decision owner needs a transparent screening rationale. Procurement, Risk and Legal are downstream reviewers, not automated decision-makers.</p></article>
    </section>
    <section className="border-b border-border pb-8"><h2 className="text-2xl font-semibold">Product workflow</h2><ol className="mt-5 grid gap-3 sm:grid-cols-5">
      {['Intake: profile and evidence','Map business use cases','Evaluate weighted criteria','Review evidence, gaps and risks','Record a human decision'].map((s,i)=><li key={s} className="rounded-lg border border-border bg-card p-4"><span className="text-xs font-semibold text-primary">Step {i+1}</span><p className="mt-2 text-sm font-medium">{s}</p></li>)}
    </ol><p className="mt-4 text-sm text-muted-foreground">The scope is preliminary screening. Formal due diligence, vendor approval, automated communications, licensed data feeds and actual PoC clearance are outside this prototype.</p></section>
    <section className="py-8"><h2 className="text-2xl font-semibold">Design decisions</h2>
      <div className="mt-5 grid gap-4 md:grid-cols-2">{[
        ['Separate fit from readiness','Use-case suitability is distinct from weighted viability and evidence confidence. High-risk items can block an Advance recommendation.'],
        ['Make uncertainty visible','Unknown scores stay in the denominator as a conservative floor, with a separate unknown-weight metric. Source candidates require human validation.'],
        ['Keep a person accountable','A decision owner records a rationale. The system blocks an Advance decision when the illustrative policy is unmet. Handoff is explicitly simulated.'],
        ['Make it safe to demonstrate','Three fictional scenarios run without credentials, external requests or AI charges. Live requests require private operator configuration.'],
      ].map(([title,body])=><article key={title} className="rounded-lg border border-border bg-card p-5"><h3 className="font-semibold">{title}</h3><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p></article>)}</div>
    </section>
    <section className="border-t border-border py-8"><h2 className="text-2xl font-semibold">Validation and success measures</h2><p className="mt-3 max-w-3xl leading-relaxed">The repository includes synthetic policy cases and automated integrity tests. These validate the deterministic screening policy and evidence-reference rules, not real-world model accuracy. Live AI quality, manual time savings and reviewer agreement must be measured in a separately authorized evaluation.</p>
      <div className="mt-5 overflow-x-auto"><table className="w-full min-w-[540px] border-collapse text-left text-sm"><thead><tr className="border-b border-border"><th className="p-3">Measure</th><th className="p-3">Validation plan</th></tr></thead><tbody>{[['Assessment completeness','Check every active criterion appears exactly once.'],['Source accuracy','Human-check each linked claim against its source.'],['Decision consistency','Compare repeated synthetic and live test runs.'],['Time to assessment','Measure manual baseline against assisted workflow.'],['Unsupported claims','Track missing, fabricated or mismatched evidence.']].map(([metric,test])=><tr key={metric} className="border-b border-border"><td className="p-3 font-medium">{metric}</td><td className="p-3 text-muted-foreground">{test}</td></tr>)}</tbody></table></div>
    </section>
    <section className="rounded-lg border border-border bg-card p-6"><h2 className="text-xl font-semibold">Ownership and limitations</h2><p className="mt-3 text-sm leading-relaxed">This is a personal portfolio prototype using AI-assisted development (the original repository was scaffolded with v0). It is not an official bank product, has not been validated in production, and uses illustrative screening rules and fictional demo data. No business impact or regulatory compliance is claimed.</p><div className="mt-5 flex flex-wrap gap-3"><a href="/" className="rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground">Try the demo</a><a href="https://github.com/ivyuduojie/venture-scout" className="rounded-md border border-border px-4 py-2.5 text-sm font-semibold">View source repository</a></div></section>
  </main>
}
