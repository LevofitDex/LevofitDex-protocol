import { useReveal } from '../components/Motion'
import { Footer } from './Home'

interface Section {
  id: string
  h: string
  p: string[]
}

function DocPage({ title, lead, sections, toc = false }: { title: string; lead: string; sections: Section[]; toc?: boolean }) {
  useReveal()
  return (
    <main id="main" className="page-in doc">
      <div className="wrap doc-in">
        {toc && (
          <nav className="doc-toc" aria-label="Contents">
            <span className="cap">Contents</span>
            {sections.map((s) => <a key={s.id} href={`#${s.id}`}>{s.h}</a>)}
          </nav>
        )}
        <article>
          <h1>{title}</h1>
          <p className="lead">{lead}</p>
          {sections.map((s) => (
            <section key={s.id} id={s.id} data-reveal>
              <h2>{s.h}</h2>
              {s.p.map((t, i) => <p key={i}>{t}</p>)}
            </section>
          ))}
        </article>
      </div>
      <Footer />
    </main>
  )
}

export function Docs() {
  return (
    <DocPage
      toc
      title="Docs"
      lead="A plain-language tour of Levofit."
      sections={[
        { id: 'overview', h: 'Overview', p: ['Levofit pairs a launchpad with a live terminal for Elysium. At present it displays open market data plus wallet balances; launch tooling follows later.'] },
        { id: 'trading', h: 'Trading', p: ['No swaps happen inside Levofit. A buy button opens that token’s pool page at an approved DEX host, after a screen naming the destination.', 'It remains disabled until the CA is published.'] },
        { id: 'elysium', h: 'Elysium', p: ['Elysium is chain 99901; its native coin, HYPE, pays transaction costs. Reads go through three open RPC endpoints that cover for one another.'] },
        { id: 'token', h: 'Token', p: ['Supply, allocation and unlock figures are placeholders until final numbers are released.'] },
        { id: 'security', h: 'Security', p: ['No signature is ever requested, no deposits are taken, and keys never get stored. Linking a signer exposes only its public address.'] },
        { id: 'risks', h: 'Risks', p: ['Fresh tokens swing hard, and shallow pools lurch on small orders. Study the risks page before touching any DEX.'] },
      ]}
    />
  )
}

export function Terms() {
  return (
    <DocPage
      title="Rules of use"
      lead="Draft structure. Counsel should review final wording before launch."
      sections={[
        { id: 'use', h: 'Using the site', p: ['Levofit supplies software that reads open chain data. Choices and custody remain with each visitor.'] },
        { id: 'no-advice', h: 'No advice', p: ['Nothing displayed recommends a purchase or a sale.'] },
        { id: 'links', h: 'Third-party links', p: ['Buy links lead to services outside Levofit’s control. Their own rules apply after departure.'] },
      ]}
    />
  )
}

export function Privacy() {
  return (
    <DocPage
      title="Privacy"
      lead="Draft structure. Counsel should review final wording before launch."
      sections={[
        { id: 'data', h: 'What gets read', p: ['A linked wallet lets pages read its public address and balances. Nothing gets signed.'] },
        { id: 'storage', h: 'Kept locally', p: ['Local storage keeps a chart timeframe plus the last connector used; clear either whenever desired.'] },
        { id: 'links', h: 'Links out', p: ['Buy links carry only public pool identifiers, never an address or a balance.'] },
      ]}
    />
  )
}

export function Risk() {
  return (
    <DocPage
      title="Risks"
      lead="Draft structure. Counsel should review final wording before launch."
      sections={[
        { id: 'volatility', h: 'Volatility', p: ['A token price can collapse to zero. Risk only what a loss would not hurt.'] },
        { id: 'liquidity', h: 'Thin liquidity', p: ['Small pools lurch on modest orders and may prove hard to leave.'] },
        { id: 'contracts', h: 'Smart contract risk', p: ['Any token or pool contract might hide bugs or hostile code. Confirm addresses first.'] },
      ]}
    />
  )
}
