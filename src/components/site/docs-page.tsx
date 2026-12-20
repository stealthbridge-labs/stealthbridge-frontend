import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { SiteShell } from "@/components/site/site-shell";
import { DOCS, type Doc, type DocLink } from "@/lib/docs";

function To({ link }: { link: DocLink }) {
  return link.href.startsWith("/")
    ? <Link href={link.href} className="sb-link inline-flex items-center gap-1.5">{link.label} <ArrowRight size={14} aria-hidden /></Link>
    : <a href={link.href} target="_blank" rel="noreferrer" className="sb-link inline-flex items-center gap-1.5">{link.label} <ArrowUpRight size={14} aria-hidden /><span className="sb-sr-only">(opens in a new tab)</span></a>;
}
const Kicker = () => <span className="sb-kicker"><span className="sb-dot" aria-hidden /> Docs <span className="sb-kicker-rule" aria-hidden /></span>;

export function DocsIndex() {
  return (
    <SiteShell current="docs">
      <div className="sb-container grid gap-10 pb-24 pt-14 md:pt-20">
        <header className="grid gap-4">
          <Kicker />
          <h1 className="sb-display sb-display-page m-0">How to use StealthBridge.</h1>
          <p className="sb-lead m-0">Short guides for people, businesses and developers. Stellar Testnet only, no real money.</p>
        </header>
        <ul className="m-0 grid list-none gap-4 p-0 md:grid-cols-2">
          {DOCS.map((d) => (
            <li key={d.slug} className="sb-panel grid content-start gap-3 !p-7">
              <h2 className="sb-h3 m-0 !text-[20px]"><Link href={`/docs/${d.slug}`} className="hover:text-mint">{d.title}</Link></h2>
              <p className="m-0 text-[15px] text-ink-2">{d.description}</p>
            </li>
          ))}
        </ul>
      </div>
    </SiteShell>
  );
}

export function DocPage({ doc }: { doc: Doc }) {
  return (
    <SiteShell current="docs">
      <div className="sb-container grid gap-10 pb-24 pt-14 md:pt-20 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-16">
        <nav aria-label="Docs" className="content-start lg:sticky lg:top-28 lg:self-start">
          <ul className="m-0 flex list-none flex-wrap gap-x-5 p-0 lg:grid">
            <li><Link href="/docs" className="flex min-h-11 items-center text-[15px] text-ink-2 hover:text-ink">All docs</Link></li>
            {DOCS.map((d) => (
              <li key={d.slug}><Link href={`/docs/${d.slug}`} aria-current={d.slug === doc.slug ? "page" : undefined} className={`flex min-h-11 items-center text-[15px] hover:text-ink ${d.slug === doc.slug ? "font-semibold text-mint" : "text-ink-2"}`}>{d.title}</Link></li>
            ))}
          </ul>
        </nav>
        <article className="grid min-w-0 max-w-[720px] gap-10">
          <header className="grid gap-4"><Kicker /><h1 className="sb-h1 m-0">{doc.title}</h1></header>
          {doc.sections.map((s) => (
            <section key={s.title} className="grid gap-3 text-[16px] leading-relaxed text-ink-2">
              <h2 className="sb-h3 m-0 text-ink">{s.title}</h2>
              {s.text?.map((t) => <p key={t} className="m-0">{t}</p>)}
              {s.steps ? <ol className="m-0 grid gap-2 pl-5">{s.steps.map((t) => <li key={t}>{t}</li>)}</ol> : null}
              {s.code ? <pre className="sb-mono m-0 overflow-x-auto rounded-xl border border-line p-4 text-ink" tabIndex={0} aria-label="Commands">{s.code}</pre> : null}
              {s.links ? <p className="m-0 flex flex-wrap gap-x-6 gap-y-2">{s.links.map((l) => <To key={l.href} link={l} />)}</p> : null}
              {s.details ? <details className="text-[15px]"><summary className="min-h-11 cursor-pointer py-3">Details</summary><p className="m-0">{s.details}</p></details> : null}
            </section>
          ))}
        </article>
      </div>
    </SiteShell>
  );
}
