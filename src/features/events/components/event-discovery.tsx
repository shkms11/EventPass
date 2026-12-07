"use client";

import { useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Search,
} from "lucide-react";
import {
  EVENT_CATEGORIES,
  formatEventDate,
  formatEventPrice,
  type EventCategory,
  type EventPageData,
} from "@/features/events/data/events";
import { Button } from "@/shared/components/ui/button";
import {
  setBrowseState,
  setCategory,
  setPage,
  setQuery,
} from "@/stores/event-browser-slice";
import { useAppDispatch, useAppSelector } from "@/stores/hooks";
import styles from "./event-discovery.module.css";

interface EventDiscoveryProps {
  initialCategory?: EventCategory;
  initialQuery: string;
  initialResult: EventPageData;
}

interface BrowseState {
  query: string;
  category: EventCategory | "All events";
  page: number;
}

function eventsUrl({ query, category, page }: BrowseState): string {
  const params = new URLSearchParams();
  const normalizedQuery = query.trim();

  if (normalizedQuery) {
    params.set("q", normalizedQuery);
  }
  if (category !== "All events") {
    params.set("category", category);
  }
  if (page > 1) {
    params.set("page", String(page));
  }

  const search = params.toString();
  return search ? `/events?${search}` : "/events";
}

function getVisiblePages(page: number, totalPages: number): number[] {
  return [...new Set([1, page - 1, page, page + 1, totalPages])]
    .filter((value) => value > 0 && value <= totalPages)
    .sort((left, right) => left - right);
}

export function EventDiscovery({
  initialCategory,
  initialQuery,
  initialResult,
}: EventDiscoveryProps) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const browseState = useAppSelector((state) => state.eventBrowser);
  const initialState = useMemo<BrowseState>(
    () => ({
      query: initialQuery,
      category: initialCategory ?? "All events",
      page: initialResult.page,
    }),
    [initialCategory, initialQuery, initialResult.page],
  );
  const activeState = browseState.initialized ? browseState.filters : initialState;

  useEffect(() => {
    dispatch(setBrowseState(initialState));
  }, [dispatch, initialState]);

  useEffect(() => {
    if (!browseState.initialized || activeState.query === initialQuery) {
      return;
    }

    const timeout = window.setTimeout(() => {
      router.push(
        eventsUrl({ ...activeState, page: 1 }),
        { scroll: false },
      );
    }, 300);

    return () => window.clearTimeout(timeout);
  }, [activeState, browseState.initialized, initialQuery, router]);

  function navigate(nextState: BrowseState) {
    router.push(eventsUrl(nextState), { scroll: false });
  }

  function handleCategoryChange(category: EventCategory | "All events") {
    dispatch(setCategory(category));
    const nextState = { ...activeState, category, page: 1 };
    navigate(nextState);
  }

  function handlePageChange(page: number) {
    dispatch(setPage(page));
    navigate({ ...activeState, page });
  }

  function clearFilters() {
    const nextState: BrowseState = {
      query: "",
      category: "All events",
      page: 1,
    };
    dispatch(setBrowseState(nextState));
    navigate(nextState);
  }

  const { events, page, pageSize, total, totalPages } = initialResult;
  const firstResult = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const lastResult = Math.min(page * pageSize, total);
  const visiblePages = getVisiblePages(page, totalPages);

  return (
    <section aria-label="Find an event" className={styles.discovery}>
      <label className={styles.searchBox}>
        <Search aria-hidden="true" size={19} />
        <span className={styles.visuallyHidden}>
          Search events, venues, or neighborhoods
        </span>
        <input
          maxLength={120}
          onChange={(event) => dispatch(setQuery(event.target.value))}
          placeholder="Search events, venues, neighborhoods..."
          type="search"
          value={activeState.query}
        />
      </label>

      <div aria-label="Filter by category" className={styles.filters} role="group">
        {(["All events", ...EVENT_CATEGORIES] as const).map((category) => (
          <Button
            aria-pressed={activeState.category === category}
            className={styles.filter}
            key={category}
            onClick={() => handleCategoryChange(category)}
            size="sm"
            type="button"
            variant={activeState.category === category ? "default" : "outline"}
          >
            {category}
          </Button>
        ))}
      </div>

      <p aria-live="polite" className={styles.resultCount}>
        {total === 0
          ? "No events to show"
          : `Showing ${firstResult}–${lastResult} of ${total} events`}
      </p>

      {events.length > 0 ? (
        <div className={styles.eventGrid}>
          {events.map((event) => (
            <article className={styles.eventCard} key={event.slug}>
              <Link
                aria-label={`View ${event.title}`}
                className={styles.eventImage}
                href={`/events/${event.slug}`}
                style={{ backgroundImage: `url("${event.image}")` }}
              >
                <span className={styles.eventBadge}>{event.badge}</span>
              </Link>
              <div className={styles.eventContent}>
                <div className={styles.eventTopline}>
                  <span>{formatEventDate(event.startsAt)}</span>
                  <span>{event.category}</span>
                </div>
                <h2>
                  <Link href={`/events/${event.slug}`}>{event.title}</Link>
                </h2>
                <p className={styles.venue}>
                  <MapPin aria-hidden="true" size={15} />
                  {event.venue} · {event.neighborhood}
                </p>
                <div className={styles.eventBottom}>
                  <span>
                    <strong>{formatEventPrice(event.price)}</strong>
                    {event.price ? " / person" : " entry"}
                  </span>
                  <Link
                    aria-label={`View details for ${event.title}`}
                    className={styles.detailsLink}
                    href={`/events/${event.slug}`}
                  >
                    Details
                    <ArrowUpRight aria-hidden="true" size={16} />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className={styles.emptyState}>
          <h2>No events match those filters yet.</h2>
          <p>Try a different search or browse every event.</p>
          <Button onClick={clearFilters} type="button">
            Clear filters
          </Button>
        </div>
      )}

      {totalPages > 1 && (
        <nav aria-label="Event result pages" className={styles.pagination}>
          <Button
            aria-label="Previous page"
            disabled={page <= 1}
            onClick={() => handlePageChange(page - 1)}
            size="icon"
            type="button"
            variant="outline"
          >
            <ChevronLeft aria-hidden="true" />
          </Button>
          <div className={styles.pageNumbers}>
            {visiblePages.map((visiblePage, index) => {
              const previousPage = visiblePages[index - 1];

              return (
                <span className={styles.pageItem} key={visiblePage}>
                  {previousPage && visiblePage - previousPage > 1 && (
                    <span aria-hidden="true" className={styles.pageEllipsis}>
                      …
                    </span>
                  )}
                  <Button
                    aria-current={page === visiblePage ? "page" : undefined}
                    aria-label={`Page ${visiblePage}`}
                    onClick={() => handlePageChange(visiblePage)}
                    size="sm"
                    type="button"
                    variant={page === visiblePage ? "default" : "outline"}
                  >
                    {visiblePage}
                  </Button>
                </span>
              );
            })}
          </div>
          <span aria-live="polite" className={styles.pageStatus}>
            Page {page} of {totalPages}
          </span>
          <Button
            aria-label="Next page"
            disabled={page >= totalPages}
            onClick={() => handlePageChange(page + 1)}
            size="icon"
            type="button"
            variant="outline"
          >
            <ChevronRight aria-hidden="true" />
          </Button>
        </nav>
      )}
    </section>
  );
}
