import { Badge } from "../../../components/ui/Badge";
import type { TeamMapNode } from "../../../services/teamMapTypes";
import { formatDate } from "../format";
import { LinkList, type ListedLink } from "./LinkList";
import { linksFrom } from "./model";
import type { Scene } from "./useTeamMapScene";

/** In the external view only the outside contacts are listed. */
function listedLinks(scene: Scene): ListedLink[] {
  const byId = new Map(scene.nodes.map((n) => [n.id, n]));
  return linksFrom(scene.focusId, scene.links).flatMap(({ id, power, files }) => {
    const node = byId.get(id);
    const listed = node && (node.outside || !scene.view.externalOnly);
    return listed ? [{ node, power, files }] : [];
  });
}

function Knowledge({ member }: { member: TeamMapNode }) {
  return (
    <p className="text-sm leading-relaxed text-app-text-muted">
      {member.files === 0
        ? "No traces in the connected sources yet."
        : `Knows ${member.files} files, ${member.soleKnowerFiles} of them nobody else does.`}
    </p>
  );
}

function Heading({ member }: { member: TeamMapNode | undefined }) {
  return (
    <>
      <div>
        <h3 className="text-base font-semibold text-app-text">
          {member?.name ?? "No external contact yet"}
        </h3>
        {member?.role && <p className="text-sm text-app-text-muted">{member.role}</p>}
      </div>
      {member?.departure && (
        <Badge variant="danger">Leaves {formatDate(member.departure.lastDay)}</Badge>
      )}
      {member && <Knowledge member={member} />}
    </>
  );
}

export function MemberAside({ scene, onSelect }: { scene: Scene; onSelect: (id: string) => void }) {
  const member = scene.present.nodes.find((n) => n.id === scene.focusId);
  const unlinked = scene.present.unlinkedIdentities;
  return (
    <aside
      aria-live="polite"
      className="space-y-3 rounded-xl border border-app-border bg-app-surface p-4"
    >
      <Heading member={member} />
      <div>
        <p className="mb-1.5 text-xs font-semibold tracking-wide text-app-text-subtle uppercase">
          {scene.view.externalOnly ? "External contacts" : "Shares knowledge with"}
        </p>
        <LinkList
          links={listedLinks(scene)}
          leaving={Boolean(member?.departure)}
          onSelect={onSelect}
          onHover={scene.setHoverId}
        />
      </div>
      {unlinked > 0 && (
        <p className="text-xs text-app-text-subtle">
          {unlinked} identities in the sources are not linked to a member; their knowledge is not on
          this map.
        </p>
      )}
    </aside>
  );
}
