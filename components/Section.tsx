// A home-page section: a rule, the title, and an optional link on the right.
export default function Section({
  id,
  title,
  aside,
  children,
}: {
  id: string;
  title: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="section" id={id} aria-labelledby={`${id}-title`}>
      <div className="section-head">
        <h2 className="section-title" id={`${id}-title`}>
          {title}
        </h2>
        {aside && <p className="meta">{aside}</p>}
      </div>
      {children}
    </section>
  );
}
