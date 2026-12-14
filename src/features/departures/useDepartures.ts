import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useQueryFetch } from "../../hooks/useQueryFetch";
import { departureService } from "../../services/departureService";
import { queryKeys } from "../../services/queryKeys";

/** The project's departures and the way to mark another member as leaving. */
export function useDepartures(projectId: string) {
  const client = useQueryClient();
  const key = queryKeys.offboarding.departures(projectId);
  const list = useQueryFetch(key, () => departureService.list(projectId), {
    enabled: projectId !== "",
  });

  const mark = useMutation({
    mutationFn: (v: { memberId: string; lastDay: string }) =>
      departureService.mark(projectId, v.memberId, v.lastDay),
    onSuccess: () => client.invalidateQueries({ queryKey: key }),
  });

  return { list, mark };
}

/** Which lines of one leaver's knowledge are taken and which are still open. */
export function useDepartureKnowledge(projectId: string, id: string) {
  return useQueryFetch(
    queryKeys.offboarding.departureKnowledge(projectId, id),
    () => departureService.knowledge(projectId, id),
    { enabled: projectId !== "" },
  );
}
