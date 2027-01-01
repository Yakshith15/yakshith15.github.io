import DeployFlow from "./DeployFlow";
import FleetMap from "./FleetMap";
import ReadPath from "./ReadPath";
import Words from "@/components/ui/Words";

// One small working drawing per project, keyed by the project's id.
const figures: Record<string, { number: number; caption: string; Drawing: React.ComponentType }> = {
  moverr: {
    number: 1,
    caption:
      "A nearby-driver search on a made-up city. Move the pin. Hollow dots have stopped sending their location and soon drop out.",
    Drawing: FleetMap,
  },
  gfs: {
    number: 2,
    caption:
      "A read, sped up. Stop a server: the client moves on to the next copy, and after three missed heartbeats the master stops listing it.",
    Drawing: ReadPath,
  },
  homelab: {
    number: 3,
    caption: "How a new version of an app reaches the cluster, sped up.",
    Drawing: DeployFlow,
  },
};

export default function ProjectFigure({ id }: { id: string }) {
  const figure = figures[id];
  if (!figure) return null;
  const { number, caption, Drawing } = figure;
  return (
    <figure className="fig">
      <Drawing />
      <figcaption className="fig-caption">
        <span className="fig-number">Fig. {number}</span>
        <Words text={caption} />
      </figcaption>
    </figure>
  );
}
