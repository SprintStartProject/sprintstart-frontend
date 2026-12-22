import { useMemo, useState } from "react";
import type { TeamMap } from "../../../services/teamMapTypes";
import { crowdedLayout, RING_LIMIT, ringLayout } from "./layout";
import {
  backbone,
  linksOf,
  neighboursOf,
  pickFocus,
  presentOf,
  viewOf,
  type Filter,
} from "./model";

/** Everything the map draws: who is on it, where, and who is selected or hovered. */
export function useTeamMapScene(data: TeamMap, requested: string | null) {
  const [filter, setFilter] = useState<Filter>("all");
  const [hoverId, setHoverId] = useState<string | null>(null);

  const present = useMemo(() => presentOf(data), [data]);
  const links = useMemo(() => linksOf(present), [present]);
  const view = viewOf(present, links, filter);
  const focusId = pickFocus(view.selectable, requested);
  const crowded = present.nodes.length > RING_LIMIT;
  // The force layout is computed once per data set; selecting somebody must not move the map.
  const settled = useMemo(
    () => (crowded ? crowdedLayout(present, links) : null),
    [crowded, present, links],
  );
  const nodes = useMemo(
    () => settled ?? ringLayout(present, focusId, links),
    [settled, present, focusId, links],
  );
  const strongest = useMemo(() => backbone(links), [links]);
  const activeId = hoverId ?? focusId;

  return {
    filter,
    setFilter,
    setHoverId,
    present,
    links,
    view,
    focusId,
    crowded,
    nodes,
    strongest,
    activeId,
    neighbours: neighboursOf(activeId, links),
  };
}

export type Scene = ReturnType<typeof useTeamMapScene>;
