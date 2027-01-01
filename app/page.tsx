import Image from "next/image";
import Link from "next/link";
import Section from "@/components/Section";
import ProjectFigure from "@/components/figures/ProjectFigure";
import CopyEmail from "@/components/ui/CopyEmail";
import Words from "@/components/ui/Words";
import {
  certifications,
  education,
  intro,
  links,
  projects,
  publication,
  siteConfig,
  stack,
  work,
} from "@/lib/site-config";
import { formatDate, getAllPosts } from "@/lib/posts";
import { resumeHref } from "@/lib/resume";

const address = links.email.replace("mailto:", "");

// Renders **marked** spans in a work point as <strong>.
function Emphasis({ text }: { text: string }) {
  return (
    <>
      {text.split("**").map((part, i) =>
        i % 2 === 1 ? <strong key={i}>{part}</strong> : <Words key={i} text={part} />,
      )}
    </>
  );
}

export default function Home() {
  const posts = getAllPosts().slice(0, 3);

  return (
    <>
      <section className="hero" aria-label="Introduction">
        <p className="meta hero-role">Software engineer · {siteConfig.location}</p>
        <h1 className="hero-name">{siteConfig.author}</h1>
        <Image
          src="/images/profile.jpg"
          alt={siteConfig.author}
          width={512}
          height={512}
          className="portrait"
          draggable={false}
          priority
        />
        <p className="lede">{intro}</p>
        <div className="actions">
          <a className="button button-main" href={resumeHref()} target="_blank" rel="noopener noreferrer">
            Résumé
          </a>
          <a className="button" href={links.github} target="_blank" rel="noopener noreferrer">
            GitHub
          </a>
          <a className="button" href={links.linkedin} target="_blank" rel="noopener noreferrer">
            LinkedIn
          </a>
          <a className="button" href={links.email}>
            Email
          </a>
        </div>
      </section>

      <Section
        id="work"
        title="Work"
        aside={
          <a href={work.url} target="_blank" rel="noopener noreferrer">
            {work.employer}
          </a>
        }
      >
        <div>
          {work.roles.map((role) => (
            <div key={role.title} className="role">
              <h3 className="role-head line">
                <span>{role.title}</span>
                <span className="meta">{role.dates}</span>
              </h3>
              <ul className="work-list">
                {role.points.map((point) => (
                  <li key={point}>
                    <Emphasis text={point} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Section>

      <Section id="projects" title="Projects" aside={<Link href="/projects/">How each one works</Link>}>
        {projects.map((project) => (
          <article key={project.id} className="plate">
            <div>
              <h3 className="plate-name">
                <Link href={`/projects/#${project.id}`}>{project.name}</Link>
              </h3>
              <p className="meta">
                {project.tagline} · {project.status}
              </p>
              <p className="plate-summary">
                <Words text={project.summary} />
              </p>
              <p className="proof">{project.proof}</p>
              <ul className="tags" aria-label="Built with">
                {project.tags.map((tag) => (
                  <li key={tag}>{tag}</li>
                ))}
              </ul>
            </div>
            <ProjectFigure id={project.id} />
          </article>
        ))}
      </Section>

      {posts.length > 0 && (
        <Section id="writing" title="Writing" aside={<Link href="/writing/">All writing</Link>}>
          <div className="entries">
            {posts.map((post) => (
              <article key={post.slug}>
                <h3 className="entry-head line">
                  <Link href={`/writing/${post.slug}/`}>{post.title}</Link>
                  <time className="meta" dateTime={post.date}>
                    {formatDate(post.date)}
                  </time>
                </h3>
                {post.description && <p className="entry-body">{post.description}</p>}
              </article>
            ))}
          </div>
        </Section>
      )}

      <Section id="stack" title="Stack">
        <dl className="stack">
          {stack.map((group) => (
            <div key={group.name}>
              <dt className="label">{group.name}</dt>
              <dd>
                <ul className="tags">
                  {group.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section id="background" title="Background">
        <dl className="facts">
          <div>
            <dt className="label">Education</dt>
            <dd>
              {education.degree}
              <br />
              <span className="muted">
                {education.institution}
                <br />
                {education.dates}, {education.grade}
              </span>
            </dd>
          </div>
          <div>
            <dt className="label">Certifications</dt>
            <dd>
              <ul className="plain-list">
                {certifications.map((cert) => (
                  <li key={cert.name}>
                    <a href={cert.url} target="_blank" rel="noopener noreferrer">
                      {cert.name}
                    </a>
                  </li>
                ))}
              </ul>
            </dd>
          </div>
          <div>
            <dt className="label">Publication</dt>
            <dd>
              <a href={publication.url} target="_blank" rel="noopener noreferrer">
                {publication.title}
              </a>
              <br />
              <span className="muted">{publication.details}</span>
            </dd>
          </div>
        </dl>
      </Section>

      <Section id="contact" title="Contact">
        <p className="contact-address">
          <a href={links.email}>{address}</a>
        </p>
        <div className="actions">
          <CopyEmail address={address} />
          <a className="button" href={links.linkedin} target="_blank" rel="noopener noreferrer">
            LinkedIn
          </a>
          <a className="button" href={links.github} target="_blank" rel="noopener noreferrer">
            GitHub
          </a>
        </div>
      </Section>
    </>
  );
}
