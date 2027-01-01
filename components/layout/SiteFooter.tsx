import { links, siteConfig } from "@/lib/site-config";

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <p className="colophon">
        © {new Date().getFullYear()} {siteConfig.author}
      </p>
      <p className="colophon site-footer-links">
        <a href={links.email}>Email</a>
        <a href={links.github} target="_blank" rel="noopener noreferrer">
          GitHub
        </a>
        <a href={links.linkedin} target="_blank" rel="noopener noreferrer">
          LinkedIn
        </a>
        <a href="#top">Back to top</a>
      </p>
    </footer>
  );
}
