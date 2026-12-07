import { redirect } from "next/navigation";
import { EventDiscovery } from "@/features/events/components/event-discovery";
import {
  EVENT_CATEGORIES,
  type EventCategory,
} from "@/features/events/data/events";
import { getEventPage } from "@/features/events/data/event-queries";
import { SiteFooter } from "@/shared/components/homepage/site-footer";
import { SiteHeader } from "@/shared/components/homepage/site-header";
import styles from "./events.module.css";

interface EventsPageProps {
  searchParams: Promise<{
    category?: string | string[];
    page?: string | string[];
    q?: string | string[];
  }>;
}

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function isEventCategory(value: string | undefined): value is EventCategory {
  return EVENT_CATEGORIES.some((category) => category === value);
}

export default async function EventsPage({ searchParams }: EventsPageProps) {
  const { category: categoryParam, page: pageParam, q: queryParam } =
    await searchParams;
  const categoryValue = firstValue(categoryParam);
  const query = firstValue(queryParam)?.trim().slice(0, 120) ?? "";
  const parsedPage = Number(firstValue(pageParam) ?? "1");
  const page =
    Number.isSafeInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const initialCategory = isEventCategory(categoryValue)
    ? categoryValue
    : undefined;
  const result = await getEventPage({
    category: initialCategory,
    query,
    page,
  });
  if (result.page !== page) {
    const params = new URLSearchParams();
    if (query) {
      params.set("q", query);
    }
    if (initialCategory) {
      params.set("category", initialCategory);
    }
    if (result.page > 1) {
      params.set("page", String(result.page));
    }
    const search = params.toString();
    redirect(search ? `/events?${search}` : "/events");
  }

  return (
    <div className={styles.page}>
      <SiteHeader />
      <main className={styles.main}>
        <div className={styles.heading}>
          <span className={styles.eyebrow}>MAKE A PLAN</span>
          <h1>Find something good.</h1>
          <p>
            Search local events, compare the details, and find a reason to get
            together.
          </p>
        </div>
        <EventDiscovery
          initialCategory={initialCategory}
          initialQuery={query}
          initialResult={result}
        />
        <p className={styles.demoNote}>
          EventPass preview · Event listings are stored in the database; online
          booking is still in development.
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
