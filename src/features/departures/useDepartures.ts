import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useQueryFetch } from "../../hooks/useQueryFetch";
import { departureService, type DepartureStep } from "../../services/departureService";
import { queryKeys } from "../../services/queryKeys";

/** The project's departures, and the ways to mark another member as leaving and to change a departure. */
export function useDepartures(projectId: string) {
  const client = useQueryClient();
  const key = queryKeys.offboarding.departures(projectId);
  const list = useQueryFetch(key, () => departureService.list(projectId), {
    enabled: projectId !== "",
  });
  const refresh = () => client.invalidateQueries({ queryKey: key });

  const mark = useMutation({
    mutationFn: (v: { memberId: string; lastDay: string }) =>
      departureService.mark(projectId, v.memberId, v.lastDay),
    onSuccess: refresh,
  });

  const update = useMutation({
    mutationFn: (v: { id: string; lastDay: string; step: DepartureStep }) =>
      departureService.update(projectId, v.id, { lastDay: v.lastDay, step: v.step }),
    onSuccess: refresh,
  });

  return { list, mark, update };
}

/** What one leaver has confirmed so far; loaded only once a manager opens the departure. */
export function useDepartureAnswers(projectId: string, id: string, enabled: boolean) {
  return useQueryFetch(
    queryKeys.offboarding.departureAnswers(projectId, id),
    () => departureService.answers(projectId, id),
    { enabled: enabled && projectId !== "" },
  );
}
