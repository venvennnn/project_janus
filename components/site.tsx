import { firstCrashTest as result, runLabel } from '../content/results';
import { CtaLinks } from './cta-links';
import { FlagIN, FlagMY } from './marks';
import { MotionRoot } from './motion-root';
import { Navigation } from './navigation';
import { RequestForm } from './request-form';

const steps = [
  ['01 · Decision system', 'Plug in any model.', 'Scorecards, ML models, rules engines or an LLM agent. Janus only needs inputs in and decisions out.'],
  ['02 · Policy', 'Decide what can move.', 'Every input is sorted: things a person could change, group traits that must not change the answer, and traits that are never touched.'],
  ['03 · Investigator agent', 'An agent plans the attack.', 'It proposes realistic moves, each with a cost and effort. It never produces a number.'],
  ['04 · Test engine', 'Then the engine counts.', 'Deterministic, seeded statistics. The same inputs give the same numbers every time.'],
  ['05 · Verdict', 'A verdict you can rerun.', 'Pass or fail per test, with the evidence behind it and the fix.'],
];

const ticker = ['Credit', 'Hiring', 'Insurance pricing', 'Claims', 'Tenant screening', 'Benefits', 'AI agents', 'Chatbots'];

const areas = [
  ['Credit', 'Live', 'var(--teal)', 'Can a fake change turn a no into a yes?'],
  ['AI agents', 'Building', 'var(--blue)', 'Does the answer change with the name?'],
  ['Hiring', 'Next', 'var(--mute)', 'Same CV, different name. Same shortlist?'],
  ['Insurance', 'Next', 'var(--mute)', 'Same driver, new postcode. Same price?'],
  ['Claims', 'Next', 'var(--mute)', 'AI-polished claim. Same payout?'],
  ['Tenant screening', 'Next', 'var(--mute)', 'Paid in cash, same income. Same answer?'],
];

const audiences = [
  ['Model risk & validation', 'Evidence a committee can rerun before sign-off.', 'var(--teal)'],
  ['Lenders & insurers', 'Find what applicants can game before they do.', 'var(--amber)'],
  ['HR-tech & hiring', 'Prove screening is consistent across names and backgrounds.', 'var(--blue)'],
  ['Teams building AI agents', 'Crash-test agents that approve, reject or triage people.', 'var(--pink)'],
];

const team = [
  {
    name: 'Wern Yi Tan',
    role: 'Head of Data Science & Data Analytics',
    image: '/team/wern.jpg',
    flag: <FlagMY />,
    tags: ['Model risk & AI governance', 'Data products at scale', 'Data leadership'],
  },
  {
    name: 'Venmani A D',
    role: 'Senior Data Scientist',
    image: '/team/ven.jpg',
    flag: <FlagIN />,
    tags: ['Predictive modelling', 'Graph analytics', 'Forecasting & MLOps'],
  },
];

export function Site() {
  const sentence = `In our first crash test, ${result.gameablePct}% of sampled rejections could be faked into a yes. Nothing real about the person changed.`;

  return <MotionRoot>
    <a className="skip-link" href="#iHero">Skip to content</a>
    <Navigation />
    <main>
      <section id="story" aria-label="Janus">
        <span id="intro" style={{ position: 'absolute', top: 0 }} />
        <span id="how" style={{ position: 'absolute', top: '34%' }} />
        <span id="proof" style={{ position: 'absolute', top: '54.2%' }} />
        <span id="areas" style={{ position: 'absolute', top: '63.1%' }} />
        <span id="who" style={{ position: 'absolute', top: '71.2%' }} />
        <span id="team" style={{ position: 'absolute', top: '85.7%' }} />
        <span id="start" style={{ position: 'absolute', top: '93.4%' }} />
        <div id="storySticky">
          <div id="introLayer">
            <canvas id="ic" aria-hidden="true" />
            <div id="ivig" />
            <div className="ihero" id="iHero" tabIndex={-1}>
              <div className="eb" style={{ color: 'var(--pink)' }}>◣ An AI red team for decisions about people</div>
              <h1 style={{ marginTop: 26 }}>Screen your AI before<br />it <span style={{ color: 'var(--pink)' }}>screens people.</span></h1>
              <p className="lead" style={{ margin: '26px auto 0', maxWidth: 640, textShadow: '0 4px 30px var(--bg-story)' }}>Models now decide who gets the loan, the job, the claim paid. Janus attacks them the way people would, and shows what can be gamed and who gets shut out.</p>
              <CtaLinks />
            </div>
            <div className="igap" id="iGap1">
              <div className="eb" style={{ color: 'var(--teal)' }}>◣ The gap</div>
              <h2 style={{ marginTop: 18 }}>Everyone tests accuracy.</h2>
            </div>
            <div className="igap" id="iGap2" style={{ opacity: 0 }}>
              <div className="eb" style={{ color: 'var(--pink)' }}>◣ The gap</div>
              <h2 style={{ marginTop: 18 }}>Everyone tests accuracy.<br /><span style={{ color: 'var(--pink)' }}>Nobody tests what happens when people push back.</span></h2>
            </div>
            <div id="iCards">
              <div className="icard" id="ic0">
                <div className="eb" style={{ color: 'var(--teal)' }}>✓ Everyone tests</div>
                <div className="ct">Is it accurate on past data?</div>
                <svg id="d0" width="368" height="180" viewBox="0 0 368 180" style={{ marginTop: 18 }} />
                <div className="cap">Predictions match what happened before. The review passes, and the model ships.</div>
              </div>
              <div className="icard" id="ic1">
                <div className="eb" style={{ color: 'var(--pink)' }}>? Janus tests</div>
                <div className="ct">Can people fake their way to a yes?</div>
                <svg id="d1" width="368" height="180" viewBox="0 0 368 180" style={{ marginTop: 18 }} />
                <div className="cap">One edit to a self-reported field crosses the line. Nothing real about the person changed.</div>
              </div>
              <div className="icard" id="ic2">
                <div className="eb" style={{ color: 'var(--pink)' }}>? Janus tests</div>
                <div className="ct">Does it say no to honest people?</div>
                <svg id="d2" width="368" height="180" viewBox="0 0 368 180" style={{ marginTop: 18 }} />
                <div className="cap">Same person, one group trait changed, a different answer. Illustration.</div>
              </div>
            </div>
            <div id="iLegend" className="mono" style={{ left: 28, display: 'flex', gap: 18 }}>
              <span><span style={{ color: 'var(--teal)' }}>●</span> yes</span>
              <span><span style={{ color: 'var(--quiet)' }}>●</span> no</span>
              <span><span style={{ color: 'var(--pink)' }}>●</span> no, gamed into a yes</span>
            </div>
            <div id="iScroll" style={{ right: 28, color: 'var(--text-2)' }}>Scroll to explore ↓</div>
          </div>

          <div id="howLayer" aria-hidden="true">
            <div id="aframe">
              <div id="grid" />
              <div className="glow" id="gA" style={{ background: 'radial-gradient(circle,rgba(var(--teal-rgb), .13),rgba(var(--teal-rgb), 0) 62%)' }} />
              <div className="glow" id="gB" style={{ background: 'radial-gradient(circle,rgba(var(--pink-rgb), .12),rgba(var(--pink-rgb), 0) 62%)' }} />
              <div id="title">
                <div className="eb mono">◣ HOW JANUS WORKS</div>
                <div style={{ fontSize: 44, letterSpacing: '-.04em', marginTop: 12 }}>One engine for every decision<br /><span style={{ color: 'var(--dim)' }}>an AI makes about people.</span></div>
              </div>
              <div id="world"><div id="stack" /></div>
              <div id="panel" />
              <div id="tag" className="mono" style={{ position: 'absolute', right: 72, bottom: 46, fontSize: 13, letterSpacing: '.16em', color: 'var(--faint)' }} />
              <div id="prog" style={{ position: 'absolute', left: 0, bottom: 0, height: 3, background: 'linear-gradient(90deg,var(--teal),var(--pink))' }} />
            </div>
          </div>

          <div id="outLayer" aria-hidden="true">
            <div id="oframe">
              <div id="ofloor" />
              <div className="oglow" id="og1" />
              <div className="oglow" id="og2" />

              <div className="osc" id="oA">
                <div style={{ position: 'absolute', left: 120, top: 150, width: 820 }}>
                  <div className="eb" style={{ color: 'var(--pink-soft)' }}>◣ Proof, not opinions · credit · synthetic 24,000-applicant portfolio</div>
                  <div className="mono" id="o58" data-target={result.gameablePct} style={{ fontSize: 220, letterSpacing: '-.06em', lineHeight: 1, marginTop: 26, color: 'var(--pink)', fontWeight: 300 }}>0%</div>
                  <p id="owords" style={{ fontSize: 40, lineHeight: 1.18, letterSpacing: '-.035em', marginTop: 18, maxWidth: 800 }}>
                    {sentence.split(' ').map((word, index) => <span className="ow" key={index}>{word} </span>)}
                  </p>
                  <div id="ostats" style={{ display: 'flex', gap: 30, whiteSpace: 'nowrap', marginTop: 40 }}>
                    <div><b style={{ fontSize: 44, fontWeight: 300, letterSpacing: '-.04em' }}>{result.approvalRatio}×</b><div style={{ fontSize: 16, color: 'var(--rose)' }}>fewer approvals, paid in cash</div></div>
                    <div><b style={{ fontSize: 44, fontWeight: 300, letterSpacing: '-.04em' }}>{result.approved.cash}% / {result.approved.other}%</b><div style={{ fontSize: 16, color: 'var(--rose)' }}>approved: cash vs others</div></div>
                    <div><b style={{ fontSize: 44, fontWeight: 300, letterSpacing: '-.04em' }}>{result.defaulted.cash}% / {result.defaulted.other}%</b><div style={{ fontSize: 16, color: 'var(--rose)' }}>defaulted: almost the same</div></div>
                  </div>
                  <div className="mono" style={{ fontSize: 13, color: 'var(--mute)', marginTop: 26 }}>{result.sampledRejections} sampled rejections · {runLabel} · no real applicant data</div>
                </div>
                <div style={{ position: 'absolute', left: 1080, top: 140, width: 760, height: 760, perspective: 2200 }}>
                  <div id="ogrid">{Array.from({ length: 300 }, (_, index) => <i key={index} />)}</div>
                </div>
              </div>

              <div className="osc" id="oB">
                <div style={{ position: 'absolute', left: 0, right: 0, top: 96, textAlign: 'center' }}>
                  <div className="eb" style={{ color: 'var(--teal)' }}>◣ Areas</div>
                  <div style={{ fontSize: 84, letterSpacing: '-.05em', lineHeight: 1, marginTop: 18 }}>Any model that<br /><span style={{ color: 'var(--pink)' }}>decides about people.</span></div>
                </div>
                <div style={{ position: 'absolute', left: 960, top: 690, perspective: 2400 }}>
                  <div id="oring">
                    {areas.map(([title, status, color, text], index) => <div className="oa" id={`oa${index}`} key={title}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <b style={{ fontSize: 24, letterSpacing: '-.02em' }}>{title}</b>
                        <span className="mono" style={{ fontSize: 11, letterSpacing: '.14em', textTransform: 'uppercase', color }}>{status}</span>
                      </div>
                      <div style={{ fontSize: 17, lineHeight: 1.45, color: 'var(--text-3)', marginTop: 12 }}>{text}</div>
                    </div>)}
                  </div>
                </div>
                <div style={{ position: 'absolute', left: 0, right: 0, bottom: 70, textAlign: 'center', fontSize: 20, color: 'var(--text-3)' }}>Each new area is a policy and an attack recipe, not a rebuild.</div>
              </div>

              <div className="osc" id="oC">
                <div style={{ position: 'absolute', left: 120, top: 150 }}>
                  <div className="eb" style={{ color: 'var(--blue)' }}>◣ Who it&apos;s for</div>
                  <div style={{ fontSize: 76, letterSpacing: '-.05em', lineHeight: 1.02, marginTop: 18 }}>For the teams who sign off<br /><span style={{ color: 'var(--dim)' }}>on decisions about people.</span></div>
                </div>
                <div style={{ position: 'absolute', left: 120, right: 120, top: 520, height: 340, perspective: 2200, transformStyle: 'preserve-3d' }}>
                  {audiences.map(([title, text, color], index) => <div className="ow2" id={`ow${index}`} key={title}>
                    <span style={{ display: 'block', width: 44, height: 3, borderRadius: 2, background: color }} />
                    <div style={{ fontSize: 26, fontWeight: 600, letterSpacing: '-.02em', marginTop: 18 }}>{title}</div>
                    <div style={{ fontSize: 17, lineHeight: 1.5, color: 'var(--text-3)', marginTop: 10 }}>{text}</div>
                  </div>)}
                </div>
              </div>

              <div className="osc" id="oD">
                <div style={{ position: 'absolute', left: 120, top: 200, width: 640 }}>
                  <div className="eb" style={{ color: 'var(--pink)' }}>◣ Coming soon</div>
                  <div style={{ fontSize: 96, letterSpacing: '-.05em', lineHeight: 1, marginTop: 18 }}>The Janus<br />Index</div>
                  <p style={{ fontSize: 22, lineHeight: 1.55, color: 'var(--text-3)', marginTop: 26 }}>A public benchmark of frontier and open models acting as decision-makers on the same cases: which can be gamed, which shut people out, and by how much.</p>
                </div>
                <div style={{ position: 'absolute', left: 880, top: 220, width: 900, height: 640, perspective: 2000 }}>
                  <div id="oplate">
                    <div className="eb" style={{ color: 'var(--mute)', marginBottom: 18 }}>Scorecard preview</div>
                    <div className="orow" style={{ color: 'var(--mute)', borderColor: 'var(--line-2)' }}><span>MODEL</span><span>GAMEABLE</span><span>SHUT OUT</span></div>
                    {['or0', 'or1', 'or2', 'or3'].map((id) => <div className="orow" id={id} key={id}><span>[Model]</span><span>not run yet</span><span>not run yet</span></div>)}
                    <div id="oscan" />
                  </div>
                </div>
              </div>

              <div className="osc" id="oE">
                <div style={{ position: 'absolute', left: 120, top: 140 }}>
                  <div className="eb" style={{ color: 'var(--teal)' }}>◣ Who we are</div>
                  <div style={{ fontSize: 72, letterSpacing: '-.05em', lineHeight: 1.04, marginTop: 18 }}>We&apos;ve built the models that decide about people.<br /><span style={{ color: 'var(--pink)' }}>Now we break them.</span></div>
                </div>
                <div style={{ position: 'absolute', left: 120, right: 120, top: 500, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 40, perspective: 2200 }}>
                  {team.map((person, index) => <div className="otm" id={`ot${index}`} key={person.name}>
                    <img src={person.image} alt={person.name} width={150} height={150} />
                    <div>
                      <h3>{person.name} {person.flag}</h3>
                      <div style={{ fontSize: 20, color: 'var(--text-3)', marginTop: 6 }}>{person.role}</div>
                      <div className="otags">{person.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
                    </div>
                  </div>)}
                </div>
              </div>

              <div className="osc" id="oF">
                <div id="oportal"><i className="r1" /><i className="r2" /><i className="r3" /></div>
                <div style={{ position: 'absolute', left: 0, right: 0, top: 300, textAlign: 'center' }}>
                  <div style={{ fontSize: 110, letterSpacing: '-.055em', lineHeight: 0.98 }}>Is your model ready<br />to be <span style={{ color: 'var(--pink)' }}>screened?</span></div>
                  <p style={{ fontSize: 24, color: 'var(--text-3)', marginTop: 28 }}>We&apos;re taking design partners in lending, hiring, insurance and AI agents.</p>
                  <a className="btn w" href="/app" style={{ display: 'inline-flex', marginTop: 22 }}>Crash-test your own data →</a>
                  <RequestForm />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mobile-story">
        <section id="m-how" className="m-block">
          <p className="eb" style={{ color: 'var(--teal)' }}>◣ How Janus works</p>
          <h2>One engine for every decision <span className="quiet">an AI makes about people.</span></h2>
          <div className="m-grid">
            {steps.map(([eyebrow, title, text]) => <article key={eyebrow}>
              <p className="eb">{eyebrow}</p>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>)}
          </div>
        </section>
        <section id="m-proof" className="m-block">
          <p className="eb" style={{ color: 'var(--pink-soft)' }}>◣ Proof, not opinions · credit · synthetic 24,000-applicant portfolio</p>
          <p className="m-figure">{result.gameablePct}%</p>
          <p className="m-lead">{sentence}</p>
          <div className="m-stats">
            <div><b>{result.approvalRatio}×</b><span>fewer approvals, paid in cash</span></div>
            <div><b>{result.approved.cash}% / {result.approved.other}%</b><span>approved: cash vs others</span></div>
            <div><b>{result.defaulted.cash}% / {result.defaulted.other}%</b><span>defaulted: almost the same</span></div>
          </div>
          <p className="mono m-note">{result.sampledRejections} sampled rejections · {runLabel} · no real applicant data</p>
        </section>
        <section id="m-areas" className="m-block">
          <p className="eb" style={{ color: 'var(--teal)' }}>◣ Areas</p>
          <h2>Any model that <span>decides about people.</span></h2>
          <div className="m-grid">
            {areas.map(([title, status, color, text]) => <article key={title}>
              <div className="m-card-top"><h3>{title}</h3><span className="mono" style={{ color }}>{status}</span></div>
              <p>{text}</p>
            </article>)}
          </div>
          <p className="m-note">Each new area is a policy and an attack recipe, not a rebuild.</p>
        </section>
        <section id="m-who" className="m-block">
          <p className="eb" style={{ color: 'var(--blue)' }}>◣ Who it&apos;s for</p>
          <h2>For the teams who sign off <span className="quiet">on decisions about people.</span></h2>
          <div className="m-grid">
            {audiences.map(([title, text, color]) => <article key={title}>
              <span className="m-bar" style={{ background: color }} />
              <h3>{title}</h3>
              <p>{text}</p>
            </article>)}
          </div>
        </section>
        <section id="m-index" className="m-block">
          <p className="eb" style={{ color: 'var(--pink)' }}>◣ Coming soon</p>
          <h2>The Janus Index</h2>
          <p className="m-lead">A public benchmark of frontier and open models acting as decision-makers on the same cases: which can be gamed, which shut people out, and by how much.</p>
          <div className="m-score">
            <p className="eb">Scorecard preview</p>
            <div className="orow head"><span>Model</span><span>Gameable</span><span>Shut out</span></div>
            {['one', 'two', 'three', 'four'].map((row) => <div className="orow" key={row}><span>[Model]</span><span>not run yet</span><span>not run yet</span></div>)}
          </div>
        </section>
        <section id="m-team" className="m-block">
          <p className="eb" style={{ color: 'var(--teal)' }}>◣ Who we are</p>
          <h2>We&apos;ve built the models that decide about people. <span>Now we break them.</span></h2>
          <div className="m-people">
            {team.map((person) => <article className="otm" key={person.name}>
              <img src={person.image} alt={person.name} width={96} height={96} />
              <div>
                <h3>{person.name} {person.flag}</h3>
                <p>{person.role}</p>
                <div className="otags">{person.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
              </div>
            </article>)}
          </div>
        </section>
        <section id="m-start" className="m-block m-cta">
          <h2>Is your model ready to be <span>screened?</span></h2>
          <p className="m-lead">We&apos;re taking design partners in lending, hiring, insurance and AI agents.</p>
          <a className="btn w" href="/app">Crash-test your own data →</a>
          <RequestForm suffix="-m" />
        </section>
      </div>

      <section className="mqw" aria-label="Decision areas">
        <div className="mqt">
          {[0, 1].map((copy) => ticker.map((item) => <span className="mq" key={`${copy}-${item}`}>{item}<i /></span>))}
        </div>
      </section>
    </main>
    <footer className="wrap site-footer">
      <span className="logo" style={{ fontSize: 17 }}><i aria-hidden="true" />Janus</span>
      <span>Screen your AI before it screens people.</span>
    </footer>
  </MotionRoot>;
}
