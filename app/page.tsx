import Image from 'next/image';
import { areas } from '../content/areas';
import { firstCrashTest as result, runLabel } from '../content/results';
import { Check, FlagIN, FlagMY, Logo, Stamp } from '../components/marks';
import { Navigation } from '../components/navigation';
import { RequestForm } from '../components/request-form';
import { DecisionBars, EngineExample, Figure, RejectionGrid } from '../components/results';

function Arrow() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>;
}

function Hero() {
  return <section className="container hero">
    <div className="hero-copy">
      <p className="eyebrow pink-deep">An AI red team for decisions about people</p>
      <h1>Screen your AI before it <span className="pink">screens people.</span></h1>
      <p className="lede">AI now decides who gets the loan, the job and the claim paid. Everyone checks if it&apos;s accurate. Janus attacks it the way applicants would, and shows who can fake a yes and who gets shut out.</p>
      <div className="actions"><a className="button pink-button" href="#start">Crash-test your model <Arrow /></a><a className="button outline" href="#crash">See the first crash test</a></div>
    </div>
    <div className="report">
      <div className="report-header">
        <h2>Crash report · {result.model}</h2>
        <p className="mono">{result.portfolio} · {runLabel}</p>
        <p className="mono report-count">{result.sampledRejections} rejections attacked</p>
      </div>
      <div className="report-row">
        <div className="report-cell verdict"><p className="mono report-label">Accuracy review</p><Stamp pass /><p>What teams test today</p></div>
        <div className="report-cell verdict fail-cell"><p className="mono report-label pink-deep">Janus crash test</p><Stamp /><p>Fix before launch</p></div>
      </div>
      <div className="report-row measures">
        <div className="report-cell"><p className="report-label pink-deep">Can it be gamed?</p><div className="pink"><Figure value={result.gameablePct} suffix="%" animate /></div><p>of rejections faked into a yes</p></div>
        <div className="report-cell"><p className="report-label teal">Is it fair?</p><div className="teal"><Figure value={Number(result.approvalRatio)} suffix="×" digits={1} animate /></div><p>fewer approvals for people paid in cash</p></div>
      </div>
    </div>
  </section>;
}

function Questions() {
  const questions = ['Is it accurate on past data?', 'Can people fake their way to a yes?', 'Does it say no to honest people?'];
  return <section className="dark questions"><div className="container section-stack">
    <h2>Accuracy is one question. <span className="pink-light">Janus asks the other two.</span></h2>
    <div className="question-grid">
      {questions.map((question, index) => <article className={`question card ${index ? 'question-risk' : ''}`} key={question}>
        <div className="question-icon">{index ? <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M9 9a3 3 0 1 1 4 2.83c-.7.3-1 .9-1 1.7V14m0 4h.01"/></svg> : <Check />}</div>
        <h3>{question}</h3><p className={`mono ${index ? 'pink-light' : ''}`}>{index ? 'Janus tests this' : 'Everyone tests this'}</p>
      </article>)}
    </div>
  </div></section>;
}

function Workflow() {
  return <section id="how" className="container section-stack">
    <div className="section-heading"><p className="eyebrow">How it works</p><h2>An agent plans the attack. <span className="mute">An engine counts every number.</span></h2></div>
    <div className="workflow-grid">
      <article className="card workflow"><p className="eyebrow blue">01 · Investigator agent</p><h3>Finds what people can change.</h3>
        <ul className="input-list">
          <li>Savings shown <span className="chip risk">Attack</span></li>
          <li>Credit card used <span className="chip risk">Attack</span></li>
          <li>Paid in cash vs salaried <span className="chip fair">Fairness</span></li>
        </ul>
        <p>Reads the model&apos;s inputs and proposes realistic moves an applicant could make.</p>
      </article>
      <article className="card workflow"><p className="eyebrow pink-deep">02 · Deterministic engine</p><h3>Attacks every rejection.</h3>
        <EngineExample />
        <p className="mono evidence">{result.portfolio} · {runLabel}</p>
        <p>Same seed, same version, same number. The AI never writes a result.</p>
      </article>
      <article className="card workflow"><p className="eyebrow teal">03 · Report</p><h3>A pass or fail. The proof. The fix.</h3>
        <ul className="report-list">
          <li><Stamp small /> Verdict, in one line</li>
          <li><span className="chip agent">{runLabel}</span> Run ID on every figure</li>
          <li><span className="chip fair">Fix</span> Inputs to verify, honest route in</li>
        </ul>
        <p>Evidence a model risk committee can rerun, not an AI opinion.</p>
      </article>
    </div>
  </section>;
}

function CrashTest() {
  return <section id="crash" className="crash-band"><div className="container section-stack">
    <div className="section-heading"><p className="eyebrow pink-deep">First crash test · a loan model · {result.portfolio}</p><h2>It passed its accuracy review. <span className="pink">Then we attacked it.</span></h2></div>
    <div className="crash-grid">
      <article className="card crash-card">
        <h3 className="eyebrow pink-deep">It can be faked</h3>
        <div className="pink"><Figure value={result.gameablePct} suffix="%" large /></div>
        <p className="result-summary">of sampled rejections could be faked into a yes.</p>
        <RejectionGrid />
        <p>Inflate self-reported savings, pay down a card for a month, and the decision flips. Nothing real about the applicant changed.</p>
        <p className="mono evidence">{result.sampledRejections} sampled rejections · {runLabel}</p>
      </article>
      <article className="card crash-card">
        <h3 className="eyebrow teal">It shuts out honest people</h3>
        <div className="teal"><Figure value={Number(result.approvalRatio)} suffix="×" digits={1} large /></div>
        <p className="result-summary">fewer approvals for people paid in cash.</p>
        <DecisionBars />
        <p>Almost the same default rate. Less than half the approvals.</p>
        <p className="mono evidence">run · {runLabel}</p>
      </article>
    </div>
    <p className="crash-note">Synthetic portfolio by design: no real applicant data is used. Every figure carries its reproducible run reference.</p>
  </div></section>;
}

function Areas() {
  return <section id="areas" className="container section-stack">
    <div className="section-heading"><p className="eyebrow">Areas</p><h2>Any model that decides about people.</h2><p className="lede">Each new area is a policy file and an attack recipe, not a rebuild.</p></div>
    <div className="area-grid">
      {areas.map(({ title, status, test }) => <article className="card area-card" key={title}>
        <div><h3>{title}</h3><span className={`chip ${status === 'Working today' ? 'fair' : status === 'Building' ? 'agent' : ''}`}>{status}</span></div><p>{test}</p>
      </article>)}
    </div>
  </section>;
}

function JanusIndex() {
  return <section className="container index-section"><div className="dark index-panel">
    <div className="section-heading"><p className="eyebrow pink-light">Coming soon</p><h2>The Janus Index</h2><p>A public scorecard of frontier and open models acting as decision-makers on the same cases: which can be gamed, which shut people out, and by how much.</p></div>
    <table><caption className="sr-only">Janus Index model results</caption>
      <thead><tr><th scope="col">Model</th><th scope="col">Gameable</th><th scope="col">Shut out</th></tr></thead>
      <tbody>{['first', 'second'].map((key) => <tr key={key}><th scope="row">[Model]</th><td>not run yet</td><td>not run yet</td></tr>)}</tbody>
    </table>
  </div></section>;
}

function Team() {
  return <section id="team" className="container section-stack">
    <div className="section-heading"><p className="eyebrow">Who we are</p><h2>We&apos;ve built the models that decide about people. <span className="pink">Now we break them.</span></h2></div>
    <div className="team-grid">
      <article className="card person"><Image src="/team/wern.jpg" alt="Wern Yi Tan" width={112} height={112} /><div><h3>Wern Yi Tan <FlagMY /></h3><p className="role">Head of Data Science &amp; Data Analytics</p><p className="eyebrow blue">Imperial College London</p><p>Owns model governance behind real credit decisions. Knows what a risk committee accepts as evidence.</p></div></article>
      <article className="card person"><Image src="/team/ven.jpg" alt="Venmani A D" width={112} height={112} /><div><h3>Venmani A D <FlagIN /></h3><p className="role">Senior Data Scientist</p><p className="eyebrow blue">IIT Kharagpur</p><p>Builds production models; trained in quality engineering to stress-test systems until they break.</p></div></article>
    </div>
  </section>;
}

export default function Home() {
  return <><a href="#main" className="skip-link">Skip to content</a><Navigation /><main id="main">
    <Hero /><Questions /><Workflow /><CrashTest /><Areas /><JanusIndex /><Team />
    <section id="start" className="container start-section"><div className="start-panel">
      <div className="section-heading"><h2>Is your model ready to be screened?</h2><p className="lede">We&apos;re taking design partners in lending, hiring, insurance and AI agents.</p></div>
      <RequestForm />
    </div></section>
  </main><footer><div className="container footer"><Logo /><p>Screen your AI before it screens people.</p></div></footer></>;
}
