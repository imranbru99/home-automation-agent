import type { Metadata } from "next";
import Link from "next/link";
import { buttonClass, buttonSecondaryClass } from "@/lib/styles";
import { money } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Latchwell" };

export default async function HomePage() {
  const [posts, quotes, plans] = await Promise.all([
    prisma.blogPost.findMany({ where: { published: true }, orderBy: { publishedAt: "desc" }, take: 3 }),
    prisma.testimonial.findMany({ orderBy: { rating: "desc" }, take: 3 }),
    prisma.pricingPlan.findMany({ orderBy: { sortOrder: "asc" }, take: 3 }),
  ]);

  return (
    <div>
      <section className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-16 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">Household coordinator</p>
          <h1 className="mt-3 max-w-xl font-serif text-5xl leading-tight md:text-6xl">Scenes stop at the lock.</h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted">
            Latchwell keeps lights, locks, thermostats, and plugs in the database. Running a scene writes those targets. If an away scene would unlock the front door while the stay-home lock rule is active, the coordinator blocks the whole run and records why.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/register" className={buttonClass}>
              Open a household
            </Link>
            <Link href="/features" className={buttonSecondaryClass}>
              See the rules
            </Link>
          </div>
        </div>
        <aside className="panel p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">Maple Court, tonight</p>
          <h2 className="mt-2 font-serif text-3xl">Leave for the train</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Mode away. Front door target is unlocked. STAY_HOME_LOCK is active because Nora is still in the house. The run is blocked. The door stays locked.
          </p>
          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex justify-between gap-4 border-b border-line pb-2">
              <dt>Front door</dt>
              <dd className="font-semibold">Stays locked</dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-line pb-2">
              <dt>Hall thermostat</dt>
              <dd className="font-semibold">Unchanged</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt>Decision</dt>
              <dd className="font-semibold text-bad">Blocked</dd>
            </div>
          </dl>
        </aside>
      </section>

      <section className="mx-auto grid w-full max-w-6xl gap-4 px-4 pb-8 md:grid-cols-3">
        {[
          ["1. Queue", "A resident picks a scene. Latchwell writes a SCENE_RUN job. No radio, no vendor cloud, no device protocol."],
          ["2. Check", "The worker loads active house rules. STAY_HOME_LOCK refuses an away unlock. COMFORT_BAND refuses a wild setpoint."],
          ["3. Record", "A completed run merges targets into device state. A blocked run writes nothing and keeps the note."],
        ].map(([title, body]) => (
          <article key={title} className="panel p-5">
            <h2 className="font-serif text-2xl">{title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{body}</p>
          </article>
        ))}
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 py-8">
        <div className="flex items-end justify-between gap-4">
          <h2 className="font-serif text-3xl">House notes</h2>
          <Link href="/blog" className="text-sm font-semibold underline underline-offset-4">
            All notes
          </Link>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {posts.map((post) => (
            <article key={post.id} className="panel p-5">
              <h3 className="font-serif text-2xl">
                <Link href={`/blog/${post.slug}`}>{post.title}</Link>
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{post.excerpt}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto grid w-full max-w-6xl gap-4 px-4 py-8 md:grid-cols-3">
        {quotes.map((quote) => (
          <blockquote key={quote.id} className="panel p-5">
            <p className="text-sm leading-relaxed">“{quote.quote}”</p>
            <footer className="mt-4 text-sm text-muted">
              {quote.author}, {quote.role}
              {quote.company ? `, ${quote.company}` : ""}
            </footer>
          </blockquote>
        ))}
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 py-8">
        <h2 className="font-serif text-3xl">Plans</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {plans.map((plan) => (
            <article key={plan.id} className={`panel p-5 ${plan.highlighted ? "border-accent" : ""}`}>
              <h3 className="font-serif text-2xl">{plan.name}</h3>
              <p className="mt-2 text-3xl font-semibold">{money(plan.priceMonthly)}<span className="text-base font-normal text-muted"> / month</span></p>
              <p className="mt-2 text-sm text-muted">{plan.description}</p>
            </article>
          ))}
        </div>
        <p className="mt-4 text-sm text-muted">Prices describe the product. This desk does not charge a card.</p>
      </section>
    </div>
  );
}
