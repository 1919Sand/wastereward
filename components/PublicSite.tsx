"use client";

import Image from "next/image";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useId, useState } from "react";
import { WASTEREWARD_WHATSAPP_DISPLAY, wasteRewardWhatsAppUrl } from "@/lib/whatsapp";

const Earth3D = dynamic(() => import("./Earth3D"), { ssr: false, loading: () => <div className="earth-fallback" /> });

const navItems = [
  ["How It Works", "/how-it-works"],
  ["Green Challenges", "/rewards"],
  ["Our Impact", "/impact"],
  ["About", "/about"]
] as const;

function GetStartedLink({ className, children }: { className: string; children: React.ReactNode }) {
  const [href, setHref] = useState("/contact?intent=join");

  useEffect(() => {
    const referralId = new URLSearchParams(window.location.search).get("ref")?.trim().toUpperCase();
    setHref(`/contact?intent=join${referralId ? `&ref=${encodeURIComponent(referralId)}` : ""}`);
  }, []);

  return <a className={className} href={href}>{children}</a>;
}

export const faqs = [
  ["What is WasteReward?", "WasteReward helps families turn everyday waste-management habits into visible progress, points and rewards."],
  ["How do I earn points?", "Your household earns points when sustainable activities are recorded and verified by your WasteReward administrator."],
  ["Can my whole family participate?", "Yes. WasteReward is designed around shared household habits, so everyone can contribute to one family goal."],
  ["How do streaks work?", "Complete your sustainable activity consistently to keep your streak alive. Your dashboard shows daily status and milestones."],
  ["How are rewards redeemed?", "Eligible households can unlock an offer in Green Pass, show the short-lived code at a participating shop and pay the remaining bill normally by UPI or cash."],
  ["How is impact calculated?", "Impact metrics are based on recorded activity. The dashboard shows your household progress; public examples are clearly marked as previews."]
];

export function Navbar() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, []);
  return <>
    <a className="skip-link" href="#main-content">Skip to content</a>
    <header className="site-nav">
    <Link className="site-brand" href="/" onClick={() => setOpen(false)}>
      <Image src="/images/wastereward-logo.jpg" alt="WasteReward" width={58} height={58} />
      <span>Waste<span>Reward</span></span>
    </Link>
    <button className="menu-toggle" aria-label={open ? "Close navigation" : "Open navigation"} aria-controls="primary-navigation" aria-expanded={open} onClick={() => setOpen(!open)}><span /><span /><span /></button>
    <nav id="primary-navigation" aria-label="Primary navigation" className={open ? "site-links open" : "site-links"}>
      {navItems.map(([label, href]) => <Link key={href} href={href} onClick={() => setOpen(false)}>{label}</Link>)}
      <div className="nav-actions"><Link href="/dashboard" className="nav-login" onClick={() => setOpen(false)}>Member Login</Link><GetStartedLink className="button button-small">Get Started <span>↗</span></GetStartedLink></div>
    </nav>
    </header>
  </>;
}

export function Footer() {
  return <footer className="site-footer"><div className="footer-main">
    <div className="footer-brand"><Image src="/images/wastereward-logo.jpg" alt="WasteReward" width={64} height={64} /><h3>Waste<span>Reward</span></h3><p>Small habits. Shared purpose.<br />A cleaner tomorrow.</p></div>
    <div><h4>Explore</h4><Link href="/how-it-works">How it works</Link><Link href="/about">About us</Link><Link href="/about">Family benefits</Link><Link href="/rewards">Green Challenges</Link><Link href="/impact">Our impact</Link><Link href="/how-it-works">Learn Waste Management</Link></div>
    <div><h4>Get Involved</h4><Link href="/contact?intent=join">Join as a Family</Link><Link href="/contact?intent=partner">Become a partner</Link><Link href="/contact?intent=ambassador">Green Ambassador</Link></div>
    <div><h4>Support</h4><Link href="/faq">FAQs</Link><Link href="/contact">Contact us</Link><Link href="/dashboard">Member Login</Link><Link href="/terms">Terms &amp; Conditions</Link><Link href="/privacy">Privacy &amp; Policy</Link></div>
  </div><aside className="footer-sponsor" aria-label="Best Caller"><span className="sponsor-mark" aria-hidden="true">BC</span><div className="sponsor-copy"><strong>Best Caller</strong><p>Identify callers, block spam calls and connect with confidence.</p></div><div className="sponsor-actions"><a href="https://bestcallerapp.com" target="_blank" rel="noopener noreferrer">Visit website <span aria-hidden="true">↗</span></a><a className="sponsor-play-link" href="https://play.google.com/store/apps/details?id=com.bestcallerapp.app" target="_blank" rel="noopener noreferrer" aria-label="Download Best Caller on Google Play"><span aria-hidden="true">▶</span><span><small>GET IT ON</small>Google Play</span></a></div></aside><div className="footer-bottom"><span>© {new Date().getFullYear()} WasteReward. Built for better habits.</span><span><Link href="/terms">Terms &amp; Conditions</Link> · <Link href="/privacy">Privacy &amp; Policy</Link></span></div></footer>;
}

function SectionTitle({ eyebrow, title, copy }: { eyebrow: string; title: string; copy?: string }) { return <div className="section-title"><p className="eyebrow">{eyebrow}</p><h2>{title}</h2>{copy && <p>{copy}</p>}</div>; }

export function FAQList({ limit }: { limit?: number }) {
  const [active, setActive] = useState<number | null>(null);
  const id = useId();
  return <div className="faq-list">{faqs.slice(0, limit).map(([question, answer], index) => {
    const panelId = `${id}-${index}`;
    return <div className={`faq-item ${active === index ? "active" : ""}`} key={question}><button onClick={() => setActive(active === index ? null : index)} aria-expanded={active === index} aria-controls={panelId}><span>{question}</span><b aria-hidden="true">{active === index ? "−" : "+"}</b></button>{active === index && <p id={panelId}>{answer}</p>}</div>;
  })}</div>;
}

function ProductFlow() { return <section className="flow-section section-wrap"><SectionTitle eyebrow="THE SIMPLE LOOP" title="From waste to worthwhile." copy="A clear path that makes the right habit feel rewarding." /><div className="flow-grid">{[["01", "Waste", "Notice what your household uses and discards.", "♻"], ["02", "Track", "Record the action and keep your progress visible.", "✓"], ["03", "Earn", "Collect points for consistent sustainable habits.", "★"], ["04", "Impact", "Watch small actions add up to a cleaner community.", "◎"]].map(([number, title, copy, icon]) => <div className="flow-card" key={title}><span className="flow-number">{number}</span><div className="flow-icon">{icon}</div><h3>{title}</h3><p>{copy}</p><span className="flow-arrow">→</span></div>)}</div></section>; }

function HowSteps() { return <section className="steps-section section-wrap"><div className="steps-image"><Image src="/images/hero-recycle.png" alt="A child carrying a recyclable waste bag" fill sizes="(max-width: 800px) 90vw, 45vw" /></div><div><SectionTitle eyebrow="HOW IT WORKS" title="Good habits work better together." copy="WasteReward makes sustainability simple enough for every member of the family." /><div className="steps-list">{[["01", "Create your family", "Set up your household profile and connect it to your WasteReward ID."], ["02", "Track the everyday", "Record waste-management and sustainable activities as they happen."], ["03", "Earn points", "Every verified action brings your family closer to its next reward."], ["04", "Build your streak", "Stay consistent, celebrate milestones and grow your impact together."]].map(([number, title, copy]) => <div className="step" key={number}><b>{number}</b><div><h3>{title}</h3><p>{copy}</p></div></div>)}</div></div></section>; }

function DashboardPreview() { return <section className="preview-section"><div className="preview-copy"><p className="eyebrow">YOUR GREEN JOURNEY</p><h2>Progress you can see. Habits you can keep.</h2><p>Already have a WasteReward ID? Your private dashboard keeps points, rankings and family progress in one place.</p><ul><li><span>✓</span>Monthly activity and points</li><li><span>✓</span>Local and India leaderboards</li><li><span>✓</span>Current and best streaks</li></ul><Link href="/dashboard" className="button">Member login <span>↗</span></Link></div><div className="dashboard-mock"><div className="mock-top"><span>WasteReward</span><span>Family dashboard · WR001</span></div><div className="mock-welcome"><div><small>YOUR GREEN JOURNEY</small><h3>Hello, Sand 👋</h3><p>Keep your green streak alive.</p></div><b>🔥 24 day streak</b></div><div className="mock-stats"><div><small>SEPTEMBER POINTS</small><strong>120</strong><span>points</span></div><div><small>CURRENT STREAK</small><strong>24</strong><span>days</span></div><div><small>YOUR RANK</small><strong>#1</strong><span>nearby</span></div></div><div className="mock-panels"><div className="mock-calendar"><small>ACTIVITY</small><h4>September 2026</h4><div className="mock-days">{Array.from({ length: 21 }, (_, i) => <i className={i < 15 ? "done" : i < 17 ? "pending" : ""} key={i}>{i + 1}</i>)}</div></div><div className="mock-reward"><small>NEXT REWARD</small><h4>🎁 Mystery Reward</h4><div className="mock-progress"><span /></div><p>80 points to go</p></div></div></div></section>; }

function RewardsPreview() { return <section className="rewards-section section-wrap"><SectionTitle eyebrow="GREEN PASS BENEFITS" title="Make every good choice count." copy="Verified habits unlock useful offers from participating neighbourhood shops—without turning your points into stored money." /><div className="reward-cards">{[["SAVE", "Everyday essentials", "100 points", "#c9e98e"], ["LOCAL", "Green Partner offers", "150 points", "#f8d88b"], ["★", "Champion benefits", "500 points", "#c5d7ef"]].map(([amount, name, points, color]) => <div className="reward-card" key={name}><div className="reward-art" style={{ background: color }}><Image src="/images/rewards.png" alt="" width={110} height={110} /></div><div><span>{points}</span><h3>{name}</h3><p>Eligibility from {points}</p></div><b>{amount}</b></div>)}</div><div className="center-link"><Link href="/rewards" className="text-link">Explore Green Pass benefits <span>→</span></Link></div></section>; }

export function HomePage() { return <><Navbar /><main id="main-content"><section className="hero hero-v2"><div className="hero-copy"><span className="hero-pill"><i aria-hidden="true" />Open to every family across India</span><h1 className="hero-headline"><span>Good Habits</span><span className="hl-green">Greener Homes</span><span>Better Rewards</span></h1><p className="hero-lead">A cleaner, greener surrounding starts with people like you. Turn your everyday small waste habits into rewards — segregate your waste, earn rewards and recognition.</p><p className="hero-kicker">Create your <strong>Family Account today.</strong></p><div className="hero-actions"><a href="/contact?intent=join" className="button button-quiet">Become a Green Family <span>→</span></a><Link href="/dashboard" className="button">Already a member — login here</Link></div></div><div className="hero-stage"><div className="earth-card"><div className="earth-canvas"><Earth3D /></div><span className="earth-badge badge-points"><b>+5</b><span>points<br />Daily activity</span></span><span className="earth-badge badge-family">🌍 One Family. One Greener Habit.</span><span className="earth-badge badge-streak">🔥 28 Days Streak</span></div></div></section><ProductFlow /><HowSteps /><DashboardPreview /><section className="family-section"><div><p className="eyebrow">ONE FAMILY, ONE GOAL</p><h2>Make sustainability<br /><em>a family habit.</em></h2><p>When everyone plays a part, the smallest daily choices become a shared source of pride.</p><div className="family-actions"><a href="/contact?intent=join" className="button">Join as a Family <span>↗</span></a><Link href="/about" className="text-link">Our purpose <span>→</span></Link></div></div><div className="family-board"><div className="family-circle">♻<small>FAMILY<br />IMPACT</small></div><div className="family-node node-one">🌱<span>Daily habits</span></div><div className="family-node node-two">🔥<span>Shared streak</span></div><div className="family-node node-three">★<span>Earn together</span></div></div></section><RewardsPreview /><section className="impact-strip"><Image src="/images/impact-banner.jpg" alt="Green palms and trees" fill sizes="100vw" /><div className="impact-overlay"><p className="eyebrow">IMPACT, MADE VISIBLE</p><h2>Every day is a chance<br />to leave less behind.</h2><Link href="/impact" className="button button-light">See our impact <span>→</span></Link></div></section><section className="faq-section section-wrap"><SectionTitle eyebrow="QUESTIONS, ANSWERED" title="A clearer way to get started." /><FAQList limit={4} /><div className="center-link"><Link href="/faq" className="text-link">See all FAQs <span>→</span></Link></div></section><CTA /></main><Footer /></>; }

function CTA() { return <section className="final-cta"><div><p className="eyebrow">YOUR NEXT GOOD HABIT</p><h2>Ready to make a difference<br /><em>one day at a time?</em></h2><p>New families can register their interest on WhatsApp. Existing members can log in with the WasteReward ID issued by the administrator.</p><GetStartedLink className="button button-light">I&apos;m interested <span>↗</span></GetStartedLink></div></section>; }

export function InteriorPage({ type }: { type: "about" | "how" | "rewards" | "impact" | "faq" | "contact" }) {
  const content = { about: ["ABOUT WASTEREWARD", "Better habits begin at home.", "WasteReward is a simple family platform that turns responsible waste habits into visible progress, motivation and meaningful rewards."], how: ["HOW IT WORKS", "Sustainability, made simple.", "A daily loop that helps your household move from intention to action."], rewards: ["GREEN CHALLENGES", "More than just segregation.", "Fun, practical challenges that turn everyday waste habits into points, badges and friendly family competition."], impact: ["OUR IMPACT", "Small habits, measurable change.", "See how everyday family actions add up — from one sorted bin at home to a cleaner, greener India."], faq: ["FAQ", "Everything you need to know.", "Start here if you are curious about how WasteReward fits into your family routine."], contact: ["CONTACT", "Let’s make better habits easier.", "Have a question, suggestion or partnership idea? We would love to hear from you."] }[type];
  return <><Navbar /><main id="main-content" className="interior"><section className="interior-hero"><p className="eyebrow">{content[0]}</p><h1>{content[1]}</h1><p>{content[2]}</p></section>{type === "about" && <AboutContent />}{type === "how" && <HowSteps />}{type === "rewards" && <ChallengesContent />}{type === "impact" && <ImpactContent />}{type === "faq" && <section className="section-wrap interior-faq"><FAQList /></section>}{type === "contact" && <ContactContent />}</main><Footer /></>;
}

function AboutContent() { return <section className="story-grid section-wrap"><div><p className="eyebrow">WHY WE EXIST</p><h2>What if doing the right thing felt rewarding?</h2><p>Waste is not only a disposal problem. It is a habit problem, a visibility problem and a community problem. WasteReward brings these pieces together in a way families can use every day.</p><p>We believe sustainability grows when it is simple, social and celebrated. That is why the platform turns small actions into progress people can see and share.</p></div><Image src="/images/gardening.png" alt="Person caring for a green garden" width={640} height={415} /></section>; }
const greenChallenges = [
  { tag: "LEARN", icon: "🧩", title: "Waste Detective", copy: "Spot and correctly sort five kinds of household waste for seven days straight.", points: 50, level: "Starter", span: "7 days" },
  { tag: "PRACTICE", icon: "♻️", title: "Segregation Streak", copy: "Keep wet and dry waste separate every single day and build an unbroken streak.", points: 150, level: "Core habit", span: "21 days" },
  { tag: "PRACTICE", icon: "🌱", title: "Compost Champion", copy: "Turn your kitchen scraps into compost instead of sending them to the landfill.", points: 120, level: "Intermediate", span: "30 days" },
  { tag: "PRACTICE", icon: "🛍️", title: "Plastic-Free Week", copy: "Say no to single-use plastic bags, bottles and cutlery for a full week.", points: 100, level: "Intermediate", span: "7 days" },
  { tag: "TOGETHER", icon: "👨‍👩‍👧", title: "Green Family League", copy: "Invite three families, combine your streaks and climb the neighbourhood board.", points: 200, level: "Community", span: "Monthly" },
  { tag: "TOGETHER", icon: "🧹", title: "Neighbourhood Clean-Up", copy: "Join or host a local clean-up drive and log it with your Family Green ID.", points: 250, level: "Community", span: "One-time" },
];

function ChallengesContent() {
  return <>
    <section className="section-wrap">
      <SectionTitle eyebrow="LEARN · PRACTICE · TOGETHER" title="Pick a challenge. Make it a habit." copy="Each challenge is a small, doable mission for your household. Complete it, log your activity and earn green points, streaks and badges along the way." />
      <div className="challenge-grid">{greenChallenges.map(c => <article className="challenge-card" key={c.title}>
        <header><span className={`challenge-tag tag-${c.tag.toLowerCase()}`}>{c.tag}</span><span className="challenge-icon">{c.icon}</span></header>
        <h3>{c.title}</h3><p>{c.copy}</p>
        <div className="challenge-meta"><span>⭐ +{c.points} pts</span><span>🗓️ {c.span}</span><span>📈 {c.level}</span></div>
        <a href="/contact?intent=join" className="text-link">Start challenge <span>↗</span></a>
      </article>)}</div>
    </section>
    <section className="how-challenge"><SectionTitle eyebrow="HOW IT WORKS" title="Three steps to a greener streak." />
      <div className="how-challenge-grid">{[["01", "Pick a challenge", "Choose a mission that fits your family — from sorting waste to going plastic-free."], ["02", "Do it & log activity", "Complete the challenge at home and submit your activity through the approved process."], ["03", "Earn points & badges", "Verified actions add points, grow your streak and unlock Green Pass benefits."]].map(([n, t, c]) => <div key={n}><b>{n}</b><h4>{t}</h4><p>{c}</p></div>)}</div>
    </section>
    <section className="section-wrap"><RewardsPreview /><div className="partner-row"><p>Complete challenges to unlock offers from participating neighbourhood partners.</p><div>{["/images/partner-britannia.png", "/images/partner-coca-cola.png", "/images/partner-dabur.png"].map(src => <Image key={src} src={src} alt="Partner logo" width={120} height={55} />)}</div></div></section>
  </>;
}
function ImpactContent() {
  return <>
    <section className="section-wrap impact-content">
      <div className="impact-stats">{[["10,000+", "Families we aim to onboard across India"], ["500 T", "Household waste targeted for proper segregation"], ["1 Lakh+", "Green actions to be logged by families"], ["25", "Cities in our first growth phase"]].map(([n, l]) => <div key={l}><strong>{n}</strong><span>{l}</span></div>)}</div>
      <p className="impact-note">These are the 2026 goals we are building toward with every family that joins. Your household&apos;s live numbers always stay private on your own dashboard.</p>
    </section>
    <section className="how-challenge"><SectionTitle eyebrow="HOW WE MEASURE IMPACT" title="From one habit to a shared story." />
      <div className="how-challenge-grid">{[["01", "Track a habit", "Every sorted bin, compost batch or plastic-free day is recorded as a verified action."], ["02", "Build consistency", "Streaks turn one-off efforts into lasting routines your whole family keeps."], ["03", "Grow collective impact", "Thousands of small verified actions add up to a measurable community footprint."]].map(([n, t, c]) => <div key={n}><b>{n}</b><h4>{t}</h4><p>{c}</p></div>)}</div>
    </section>
    <section className="belief-section"><div className="belief-copy"><p className="eyebrow">OUR BELIEF</p><h2>A cleaner India begins with <em>every home.</em></h2><p>Waste management is not only the job of municipal authorities. It begins with the everyday choices we make at home. WasteReward helps families learn, participate and build better habits together.</p><a href="/contact?intent=join" className="button button-light">Become a Green Family <span>↗</span></a></div>
      <div className="belief-grid">{[["🏠", "Every home", "A starting point for change."], ["👨‍👩‍👧", "Every family", "A partner in the journey."], ["🌳", "Every community", "A shared responsibility."], ["🌍", "One greener India", "A collective ambition."]].map(([i, t, c]) => <div key={t}><span>{i}</span><strong>{t}</strong><p>{c}</p></div>)}</div>
    </section>
    <section className="section-wrap"><div className="story-grid impact-story"><div><p className="eyebrow">A CLEARER PICTURE</p><h2>Impact should feel close, not abstract.</h2><p>Every recorded action gives families a clearer picture of their own progress. As the community grows, those individual habits create a shared story of care.</p><Link href="/dashboard" className="button">See your dashboard <span>↗</span></Link></div><div className="impact-earth-art"><div className="earth-glow" /><Image src="/images/earth-impact.png" alt="Green Earth surrounded by recycling arrows and leaves" width={1463} height={1920} sizes="(max-width: 650px) 78vw, 42vw" /></div></div></section>
  </>;
}
const INDIAN_STATES = ["Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal", "Andaman & Nicobar Islands", "Chandigarh", "Dadra & Nagar Haveli and Daman & Diu", "Delhi", "Jammu & Kashmir", "Ladakh", "Lakshadweep", "Puducherry"];

function ContactContent() {
  const [state, setState] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [message, setMessage] = useState("");
  const [interest, setInterest] = useState({ subject: "", message: "", referralId: "" });
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const intent = params.get("intent");
    if (intent === "join") {
      const referral = params.get("ref")?.trim().toUpperCase();
      setInterest({ subject: "I’m interested in joining WasteReward", message: referral ? `I would like to join WasteReward as a family. Referral ID: ${referral}` : "I would like to join WasteReward as a family. Please share the next steps.", referralId: referral ?? "" });
    } else if (intent === "partner") {
      setInterest({ subject: "I’m interested in becoming a WasteReward partner", message: "Our business would like to become a WasteReward Green Partner. Please share how partnership works and the next steps.", referralId: "" });
    } else if (intent === "ambassador") {
      setInterest({ subject: "I’d like to become a Green Ambassador", message: "I would like to volunteer as a WasteReward Green Ambassador. Please share how I can help and the next steps.", referralId: "" });
    }
  }, []);
  async function submitContact(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setState("sending"); setMessage("");
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.fromEntries(form)) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "We could not send your message.");
      event.currentTarget.reset(); setState("success"); setMessage("Thank you — your message has been sent.");
    } catch (error) { setState("error"); setMessage(error instanceof Error ? error.message : "We could not send your message."); }
  }
  const whatsappMessage = ["Hi, I’m interested in starting WasteReward for my family.", interest.referralId ? `Referral ID: ${interest.referralId}` : "", "Please help me with the onboarding process."].filter(Boolean).join("\n");
  return <section className="contact-grid section-wrap"><div><p className="eyebrow">SAY HELLO</p><h2>We&apos;re listening.</h2><p>For questions about your account, rewards or bringing WasteReward to your community, send us a note.</p><div className="contact-note"><span>✉</span><div><b>Contact form</b><small>We&apos;ll respond through the details you provide.</small></div></div></div><div className="contact-actions-column"><a className="whatsapp-contact-card" href={wasteRewardWhatsAppUrl(whatsappMessage)} target="_blank" rel="noreferrer"><span className="whatsapp-contact-icon">WA</span><div><small>FASTEST WAY TO GET STARTED</small><strong>WhatsApp me</strong><b>{WASTEREWARD_WHATSAPP_DISPLAY}</b><p>Tap to send “I&apos;m interested” and start your family onboarding.</p></div><i>↗</i></a><form className="contact-form" onSubmit={submitContact}><label>Name<input required name="name" autoComplete="name" placeholder="Your name" /></label><label>Email<input required type="email" name="email" autoComplete="email" placeholder="you@example.com" /></label><div className="field-row"><label>Mobile number<input required type="tel" name="phone" autoComplete="tel" inputMode="tel" pattern="[0-9+\s-]{10,15}" maxLength={15} placeholder="10-digit mobile number" /></label><label>State<select required name="state" defaultValue=""><option value="" disabled>Select your state</option>{INDIAN_STATES.map(s => <option key={s} value={s}>{s}</option>)}</select></label></div><label className="form-honeypot" aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off" /></label><label>Subject<input key={`subject-${interest.subject}`} required name="subject" defaultValue={interest.subject} placeholder="How can we help?" /></label><label>Message<textarea key={`message-${interest.message}`} required name="message" rows={5} defaultValue={interest.message} placeholder="Tell us a little more..." /></label>{message && <p className={state === "success" ? "success-message" : "form-error"} role="status">{message}</p>}<button className="button" type="submit" disabled={state === "sending"}>{state === "sending" ? "Sending…" : <>Send message <span>↗</span></>}</button></form></div></section>;
}
