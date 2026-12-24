import { startTransition, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { SectionAction } from "../../components/analytics/section-controls";
import {
  DataTable,
  DataTableHeader,
  DataTableRow,
} from "../../components/data-display/data-table";
import { TableFeedbackState } from "../../components/feedback/states";
import { SearchInput } from "../../components/forms/search-input";
import {
  PageContainer,
  PageHeader,
} from "../../components/layout/page-container";
import { Pagination } from "../../components/navigation/pagination";
import { RiderLink } from "../../components/navigation/rider-navigation";
import { SegmentedControl } from "../../components/navigation/segmented-control";
import { SummaryBanner } from "../../components/ui/panel";
import { routes } from "../../config/routes";
import { pageMeta } from "../../config/seo";
import { usePageMeta } from "../../hooks/use-page-meta";
import { formatCountryName } from "../../utils/countries";
import { useTeamStints } from "./api/get-transfers";
import { currentLineups, type Lineup } from "./transfers/lineups";
import { riderName } from "./transfers/transfer-board";
import styles from "./teams-page.module.css";

const PAGE_SIZE = 20;

type ViewMode = "teams" | "riders";

const year = (date: string) => date.slice(0, 4);

/** The most common countries of a line-up, most riders first. */
function topCountries(team: Lineup) {
  const counts = new Map<string, number>();
  for (const { stint } of team.riders) {
    if (stint.countryCode) {
      counts.set(stint.countryCode, (counts.get(stint.countryCode) ?? 0) + 1);
    }
  }
  return [...counts]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 3)
    .map(([code]) => code)
    .join(" · ");
}

/**
 * Analytics › Teams & Riders: the current line-ups from the riders' team periods, as a table of
 * teams or a table of riders, searchable and paged like the ranking. A team opens its riders.
 */
export default function TeamsPage() {
  usePageMeta(pageMeta.teams);
  const [searchParams, setSearchParams] = useSearchParams();
  const view: ViewMode =
    searchParams.get("view") === "riders" ? "riders" : "teams";
  const teamFilter = searchParams.get("team");
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const stints = useTeamStints();

  const update = (changes: Record<string, string | null>) =>
    startTransition(() =>
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current);
          for (const [key, value] of Object.entries(changes)) {
            if (value) next.set(key, value);
            else next.delete(key);
          }
          if (!("page" in changes)) next.delete("page");
          return next;
        },
        { replace: true, preventScrollReset: true },
      ),
    );

  const lineups = useMemo(
    () => currentLineups(stints.data ?? []),
    [stints.data],
  );
  const latestYear = useMemo(
    () =>
      (stints.data ?? []).reduce(
        (latest, stint) =>
          year(stint.validFrom) > latest ? year(stint.validFrom) : latest,
        "",
      ),
    [stints.data],
  );
  const riders = useMemo(
    () =>
      lineups
        .flatMap((team) => team.riders.map((rider) => ({ ...rider, team })))
        .sort((a, b) => riderName(a.stint).localeCompare(riderName(b.stint))),
    [lineups],
  );

  const needle = query.trim().toLocaleLowerCase();
  const matches = (text: string) => text.toLocaleLowerCase().includes(needle);
  const filteredTeam = teamFilter
    ? (lineups.find((team) => team.id === teamFilter) ?? null)
    : null;
  const shownTeams = needle
    ? lineups.filter(
        (team) =>
          matches(team.name) ||
          team.riders.some((rider) => matches(riderName(rider.stint))),
      )
    : lineups;
  const shownRiders = riders.filter(
    (rider) =>
      (!filteredTeam || rider.team.id === filteredTeam.id) &&
      (!needle || matches(riderName(rider.stint)) || matches(rider.team.name)),
  );
  const total = view === "teams" ? shownTeams.length : shownRiders.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const offset = (currentPage - 1) * PAGE_SIZE;

  return (
    <PageContainer>
      <PageHeader
        title="Teams & Riders"
        eyebrow="Analytics / Teams / Riders"
        description="Current line-ups: every team with its riders, and every rider with the year they joined and the team they came from."
        actions={<SectionAction to={routes.transfers}>Transfers</SectionAction>}
      />
      <div className={styles.toolbar}>
        <SegmentedControl
          label="View"
          value={view}
          onChange={(value) =>
            update({ view: value === "teams" ? null : value, team: null })
          }
          options={[
            { value: "teams", label: "Teams" },
            { value: "riders", label: "Riders" },
          ]}
        />
        <SearchInput
          value={query}
          placeholder="Search teams or riders..."
          label="Search teams or riders"
          onChange={(event) => {
            const value = event.currentTarget.value;
            setQuery(value);
            update({ q: value.trim() });
          }}
        />
      </div>
      {stints.isPending ? (
        <TableFeedbackState type="loading" />
      ) : stints.isError ? (
        <TableFeedbackState
          type="error"
          onRetry={() => void stints.refetch()}
        />
      ) : (
        <>
          <SummaryBanner>
            {filteredTeam
              ? `${filteredTeam.name} · ${filteredTeam.riders.length} Riders · Current line-up`
              : `${lineups.length} Teams · ${riders.length} Riders · Current line-ups`}
          </SummaryBanner>
          <section className={styles.frame} aria-labelledby="teams-table-title">
            <header className={styles.frameHeader}>
              <div>
                <h2 id="teams-table-title">
                  {view === "teams"
                    ? "Teams"
                    : (filteredTeam?.name ?? "Riders")}
                </h2>
                <p>
                  {view === "teams"
                    ? "Largest line-ups first; open a team to see its riders"
                    : "Riders in their current team, with where they came from"}
                </p>
              </div>
              {filteredTeam ? (
                <button
                  type="button"
                  className={styles.clear}
                  onClick={() => update({ team: null })}
                >
                  All riders ×
                </button>
              ) : null}
            </header>
            {total === 0 ? (
              <TableFeedbackState type="empty" />
            ) : view === "teams" ? (
              <DataTable embedded>
                <DataTableHeader>
                  <tr>
                    <th>#</th>
                    <th data-column="rider">Team</th>
                    <th>Code</th>
                    <th>Riders</th>
                    <th>New in {latestYear}</th>
                    <th>Countries</th>
                    <th>Longest serving</th>
                  </tr>
                </DataTableHeader>
                <tbody>
                  {shownTeams
                    .slice(offset, offset + PAGE_SIZE)
                    .map((team, index) => {
                      const joined = team.riders.filter(
                        (rider) => year(rider.stint.validFrom) === latestYear,
                      ).length;
                      const longest = team.riders.at(-1);
                      return (
                        <DataTableRow key={team.id}>
                          <td>{offset + index + 1}</td>
                          <td data-column="rider">
                            <button
                              type="button"
                              className={styles.teamLink}
                              onClick={() =>
                                update({
                                  view: "riders",
                                  team: team.id,
                                  q: null,
                                })
                              }
                            >
                              {team.name}
                            </button>
                          </td>
                          <td className={styles.muted}>{team.code ?? "--"}</td>
                          <td>{team.riders.length}</td>
                          <td
                            className={joined > 0 ? styles.new : styles.muted}
                          >
                            {joined}
                          </td>
                          <td className={styles.muted}>
                            {topCountries(team) || "--"}
                          </td>
                          <td>
                            {longest ? (
                              <span className={styles.serving}>
                                <RiderLink riderId={longest.stint.riderId}>
                                  {riderName(longest.stint)}
                                </RiderLink>
                                <span className={styles.muted}>
                                  since {year(longest.stint.validFrom)}
                                </span>
                              </span>
                            ) : (
                              "--"
                            )}
                          </td>
                        </DataTableRow>
                      );
                    })}
                </tbody>
              </DataTable>
            ) : (
              <DataTable embedded>
                <DataTableHeader>
                  <tr>
                    <th>#</th>
                    <th data-column="rider">Rider</th>
                    <th>Country</th>
                    <th>Team</th>
                    <th>Since</th>
                    <th>Previous team</th>
                  </tr>
                </DataTableHeader>
                <tbody>
                  {shownRiders
                    .slice(offset, offset + PAGE_SIZE)
                    .map(({ stint, previousTeam, team }, index) => (
                      <DataTableRow key={stint.id}>
                        <td>{offset + index + 1}</td>
                        <td data-column="rider">
                          <RiderLink riderId={stint.riderId}>
                            {riderName(stint)}
                          </RiderLink>
                        </td>
                        <td className={styles.muted}>
                          {formatCountryName(stint.countryCode)}
                        </td>
                        <td>
                          <button
                            type="button"
                            className={styles.teamLink}
                            onClick={() => update({ team: team.id, q: null })}
                          >
                            {team.name}
                          </button>
                        </td>
                        <td
                          className={
                            year(stint.validFrom) === latestYear
                              ? styles.new
                              : undefined
                          }
                        >
                          {year(stint.validFrom)}
                        </td>
                        <td className={styles.muted}>{previousTeam ?? "--"}</td>
                      </DataTableRow>
                    ))}
                </tbody>
              </DataTable>
            )}
          </section>
          {totalPages > 1 ? (
            <Pagination
              page={currentPage}
              totalPages={totalPages}
              pageSize={PAGE_SIZE}
              onPageChange={(next) => update({ page: String(next) })}
            />
          ) : null}
        </>
      )}
    </PageContainer>
  );
}
