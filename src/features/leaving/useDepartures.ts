import { useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { useQueryFetch } from "../../hooks/useQueryFetch";
import { departureService } from "../../services/departureService";
import { queryKeys } from "../../services/queryKeys";
import type { DepartureStep } from "../../services/teamMapTypes";

/** The project's departures, and marking and advancing them; the team map is refreshed after each. */
export function useDepartures(projectId: string) {
  const queryClient = useQueryClient();
  const departures = useQueryFetch(
    queryKeys.offboarding.departures(projectId),
    () => departureService.fetchDepartures(projectId),
    { enabled: projectId !== "" },
  );

  const refresh = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.offboarding.departures(projectId) }),
      queryClient.invalidateQueries({ queryKey: queryKeys.offboarding.teamMap(projectId) }),
    ]);
  }, [projectId, queryClient]);

  const mark = useCallback(
    async (memberId: string, lastDay: string) => {
      await departureService.markLeaving(projectId, memberId, lastDay);
      await refresh();
    },
    [projectId, refresh],
  );

  const setStep = useCallback(
    async (departureId: string, step: DepartureStep) => {
      await departureService.setStep(projectId, departureId, step);
      await refresh();
    },
    [projectId, refresh],
  );

  const setLastDay = useCallback(
    async (departureId: string, lastDay: string) => {
      await departureService.setLastDay(projectId, departureId, lastDay);
      await refresh();
    },
    [projectId, refresh],
  );

  const remove = useCallback(
    async (departureId: string) => {
      await departureService.remove(projectId, departureId);
      await refresh();
    },
    [projectId, refresh],
  );

  return { departures, mark, setStep, setLastDay, remove };
}
