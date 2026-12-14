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
  const refresh = () => client.invalidateQueries({ queryKey: key });

  const mark = useMutation({
    mutationFn: (v: { memberId: string; lastDay: string }) =>
      departureService.mark(projectId, v.memberId, v.lastDay),
    onSuccess: refresh,
  });

  return { list, mark };
}

/** What one leaver has confirmed so far; loaded only once a manager opens the departure. */
export function useDepartureAnswers(projectId: string, id: string, enabled: boolean) {
  return useQueryFetch(
    queryKeys.offboarding.departureAnswers(projectId, id),
    () => departureService.answers(projectId, id),
    { enabled: enabled && projectId !== "" },
  );
}
