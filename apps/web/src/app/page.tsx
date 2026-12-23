import Link from 'next/link';

const FEATURED_FIELDS = [
  {
    slug: 'software-engineering',
    name: 'Software Engineering',
    description: 'Build reliable APIs, web applications, and scalable backend systems.',
  },
  {
    slug: 'ai-machine-learning',
    name: 'AI & Machine Learning',
    description: 'Learn Python, core ML fundamentals, and applied deep learning workflows.',
  },
  {
    slug: 'cybersecurity',
    name: 'Cybersecurity',
    description: 'Protect web applications, networks, and infrastructure from modern threats.',
  },
] as const;

const FEATURED_ROADMAPS = [
  {
    slug: 'backend-engineering-foundations',
    field: 'Backend Engineering',
    title: 'Backend Engineering Foundations',
    summary: 'HTTP, Git, and relational databases structured into sequenced stages.',
    meta: 'Beginner · 24 est. hours',
  },
  {
    slug: 'ai-ml-starter-draft',
    field: 'AI & Machine Learning',
    title: 'AI & Machine Learning Starter',
    summary: 'Foundational roadmap coming soon for aspiring machine learning engineers.',
    meta: 'Draft · Upcoming',
  },
] as const;

export default function HomePage() {
  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <span className="hero__eyebrow">Guided Tech Careers</span>
        <h1 id="hero-title" className="hero__title">
          Turn scattered tech advice into a clear learning roadmap.
        </h1>
        <p className="hero__subtitle">
          Pathly helps students explore technology fields, compare career roles, follow versioned
          step-by-step roadmaps, and track completion across verified learning resources.
        </p>
        <div className="hero__actions" id="get-started">
          <Link href="#featured-fields" className="btn btn--primary">
            Explore fields
          </Link>
          <Link href="#featured-roadmaps" className="btn btn--secondary">
            Browse roadmaps
          </Link>
        </div>
      </section>

      <section id="featured-fields" className="section" aria-labelledby="fields-heading">
        <div className="section__header">
          <h2 id="fields-heading" className="section__title">
            Featured fields
          </h2>
          <p className="section__subtitle">Live catalog integration arrives in M2</p>
        </div>
        <div className="grid grid--3">
          {FEATURED_FIELDS.map((field) => (
            <article key={field.slug} className="card">
              <span className="card__tag">Field</span>
              <h3 className="card__title">{field.name}</h3>
              <p className="card__body">{field.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="featured-roadmaps" className="section" aria-labelledby="roadmaps-heading">
        <div className="section__header">
          <h2 id="roadmaps-heading" className="section__title">
            Featured roadmaps
          </h2>
          <p className="section__subtitle">Starter R1 skeletons</p>
        </div>
        <div className="grid grid--2">
          {FEATURED_ROADMAPS.map((roadmap) => (
            <article key={roadmap.slug} className="card">
              <span className="card__tag">{roadmap.field}</span>
              <h3 className="card__title">{roadmap.title}</h3>
              <p className="card__body">{roadmap.summary}</p>
              <p className="section__subtitle" style={{ marginTop: 10 }}>
                {roadmap.meta}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section id="how-it-works" className="section" aria-labelledby="resources-heading">
        <div className="section__header">
          <h2 id="resources-heading" className="section__title">
            Curated resources &amp; progress
          </h2>
        </div>
        <div className="grid grid--3">
          <article className="card">
            <h3 className="card__title">Verified links</h3>
            <p className="card__body">
              Resources carry verification status and community reporting so broken links stay out
              of your study plan.
            </p>
          </article>
          <article className="card">
            <h3 className="card__title">Versioned roadmaps</h3>
            <p className="card__body">
              Enrollments stay pinned to a roadmap version so curriculum updates never break your
              completed milestones.
            </p>
          </article>
          <article className="card">
            <h3 className="card__title">Clear progress math</h3>
            <p className="card__body">
              Progress measures required activities only—optional deep dives are encouraged without
              skewing completion.
            </p>
          </article>
        </div>
      </section>
    </>
  );
}
