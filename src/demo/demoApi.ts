import { demoEnd, demoSession, demoStart } from "./demoInterview";
import { PROJECT_ID, ME, MANAGED_PROJECTS, PROJECTS, MY_OVERVIEW } from "./demoData";
import {
  demoDepartures,
  demoMarkDeparture,
  demoRemoveDeparture,
  demoUpdateDeparture,
} from "./demoDepartures";
import { demoContacts, demoTeamMap } from "./demoTeamMap";

type Handler = (match: RegExpMatchArray, body: string | null) => unknown;

const EMPTY_PAGE = { items: [], page: { size: 20, number: 0, totalElements: 0, totalPages: 0 } };

const ROUTES: [string, RegExp, Handler][] = [
  ["GET", /^\/api\/v1\/users\/me$/, () => ME],
  ["GET", /^\/api\/v1\/users\/me\/projects$/, () => [{ id: PROJECT_ID, name: "Payments" }]],
  ["GET", /^\/api\/v1\/admin\/projects$/, () => PROJECTS],
  ["GET", /^\/api\/v1\/projects\/managed$/, () => MANAGED_PROJECTS],
  ["GET", /^\/api\/v1\/me\/skills$/, () => [{ skillId: "s1", level: 3 }]],
  ["GET", /^\/api\/v1\/skills$/, () => []],
  [
    "GET",
    /^\/api\/v1\/users\/me\/dashboard\/layout$/,
    () => ({ version: 2, items: [], updatedAt: null }),
  ],
  ["GET", /^\/api\/v1\/onboarding\/me\/buddy\/sessions$/, () => ({ sessions: [] })],
  ["GET", /^\/api\/v1\/onboarding\/me\/team-overview$/, () => MY_OVERVIEW],
  ["GET", /^\/api\/v1\/projects\/[^/]+\/artifacts$/, () => EMPTY_PAGE],
  ["GET", /^\/api\/v1\/projects\/[^/]+\/offboarding\/team-map$/, () => demoTeamMap()],
  ["GET", /^\/api\/v1\/projects\/[^/]+\/offboarding\/contacts$/, () => demoContacts()],
  ["GET", /^\/api\/v1\/projects\/[^/]+\/offboarding\/departures$/, () => demoDepartures()],
  [
    "POST",
    /^\/api\/v1\/projects\/[^/]+\/offboarding\/departures$/,
    (_match, body) => demoMarkDeparture(body),
  ],
  [
    "PATCH",
    /^\/api\/v1\/projects\/[^/]+\/offboarding\/departures\/([^/]+)$/,
    (match, body) => demoUpdateDeparture(match[1] ?? "", body),
  ],
  [
    "DELETE",
    /^\/api\/v1\/projects\/[^/]+\/offboarding\/departures\/([^/]+)$/,
    (match) => demoRemoveDeparture(match[1] ?? ""),
  ],
  [
    "GET",
    /^\/api\/v1\/me\/interview$/,
    () => ({ departureId: "d1", lastDay: "2026-12-31", session: null }),
  ],
  ["POST", /^\/api\/v1\/me\/interview\/sessions$/, () => demoStart()],
  ["GET", /^\/api\/v1\/me\/interview\/sessions\/[^/]+$/, () => demoSession()],
  ["POST", /^\/api\/v1\/me\/interview\/sessions\/[^/]+\/end$/, () => demoEnd()],
];

/** The test-data answer for one API call, or `undefined` when there is none. */
export function demoRoute(method: string, url: string, body: string | null): unknown {
  const path = url.split("?")[0] ?? url;
  for (const [verb, pattern, handler] of ROUTES) {
    const match = verb === method ? path.match(pattern) : null;
    if (match) return handler(match, body);
  }
  return undefined;
}
