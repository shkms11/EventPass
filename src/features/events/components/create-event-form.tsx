"use client";

import Link from "next/link";
import { useActionState } from "react";
import { EVENT_CATEGORIES } from "@/features/events/data/events";
import {
  createEvent,
  type CreateEventState,
} from "@/features/events/actions/create-event";
import { SiteFooter } from "@/shared/components/homepage/site-footer";
import { SiteHeader } from "@/shared/components/homepage/site-header";
import styles from "./create-event-form.module.css";

const initialState: CreateEventState = {};

function FieldError({ errors }: { errors?: string[] }) {
  if (!errors?.length) {
    return null;
  }

  return <span className={styles.fieldError} role="alert">{errors[0]}</span>;
}

export function CreateEventForm({
  willBecomeOrganizer,
}: {
  willBecomeOrganizer: boolean;
}) {
  const [state, formAction, isPending] = useActionState(createEvent, initialState);

  return (
    <div className={styles.page}>
      <SiteHeader />
      <main className={styles.main}>
        <Link className={styles.backLink} href="/organize">
          Back to organizer info
        </Link>
        <header className={styles.heading}>
          <span className={styles.eyebrow}>EVENT SETUP</span>
          <h1>Create an event</h1>
          <p>
            Add the details guests need to plan their visit. Your listing will be
            published as soon as it is created.
            {willBecomeOrganizer &&
              " Creating your first event also enables your organizer dashboard."}
          </p>
        </header>

        <form action={formAction} className={styles.form}>
          <section aria-labelledby="basics-heading" className={styles.section}>
            <h2 id="basics-heading">The essentials</h2>
            <label className={styles.field}>
              <span>Event name <b aria-hidden="true">*</b></span>
              <input autoComplete="off" maxLength={100} minLength={3} name="title" required />
              <FieldError errors={state.fieldErrors?.title} />
            </label>
            <div className={styles.twoColumns}>
              <label className={styles.field}>
                <span>Category <b aria-hidden="true">*</b></span>
                <select defaultValue="" name="category" required>
                  <option disabled value="">Choose a category</option>
                  {EVENT_CATEGORIES.map((category) => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
                <FieldError errors={state.fieldErrors?.category} />
              </label>
              <label className={styles.field}>
                <span>Event image URL (HTTPS) <b aria-hidden="true">*</b></span>
                <input
                  autoComplete="url"
                  name="image"
                  maxLength={2048}
                  placeholder="https://example.com/event-image.jpg"
                  required
                  type="url"
                />
                <FieldError errors={state.fieldErrors?.image} />
              </label>
            </div>
            <label className={styles.field}>
              <span>Description <b aria-hidden="true">*</b></span>
              <textarea
                maxLength={5000}
                minLength={30}
                name="description"
                placeholder="Tell guests what the experience is like, who it is for, and what they should know."
                required
                rows={6}
              />
              <span className={styles.hint}>30–5,000 characters</span>
              <FieldError errors={state.fieldErrors?.description} />
            </label>
          </section>

          <section aria-labelledby="schedule-heading" className={styles.section}>
            <h2 id="schedule-heading">When and where</h2>
            <div className={styles.twoColumns}>
              <label className={styles.field}>
                <span>Date <b aria-hidden="true">*</b></span>
                <input min={new Date().toISOString().slice(0, 10)} name="startsAt" required type="date" />
                <FieldError errors={state.fieldErrors?.startsAt} />
              </label>
              <label className={styles.field}>
                <span>Start time <b aria-hidden="true">*</b></span>
                <input name="startTime" required type="time" />
                <FieldError errors={state.fieldErrors?.startTime} />
              </label>
              <label className={styles.field}>
                <span>Venue <b aria-hidden="true">*</b></span>
                <input autoComplete="off" maxLength={120} minLength={2} name="venue" required />
                <FieldError errors={state.fieldErrors?.venue} />
              </label>
              <label className={styles.field}>
                <span>Neighborhood or district <b aria-hidden="true">*</b></span>
                <input autoComplete="address-level3" maxLength={100} minLength={2} name="neighborhood" required />
                <FieldError errors={state.fieldErrors?.neighborhood} />
              </label>
              <label className={styles.field}>
                <span>City <b aria-hidden="true">*</b></span>
                <input autoComplete="address-level2" maxLength={100} minLength={2} name="city" required />
                <FieldError errors={state.fieldErrors?.city} />
              </label>
            </div>
          </section>

          <section aria-labelledby="tickets-heading" className={styles.section}>
            <h2 id="tickets-heading">Tickets</h2>
            <p className={styles.sectionIntro}>
              Ticket checkout is not available yet. Set the starting price and
              available spots guests will see on the listing.
            </p>
            <div className={styles.twoColumns}>
              <label className={styles.field}>
                <span>Ticket price (USD) <b aria-hidden="true">*</b></span>
                <input
                  defaultValue="0"
                  min="0"
                  max="100000"
                  name="price"
                  required
                  step="1"
                  type="number"
                />
                <span className={styles.hint}>Enter 0 for a free event.</span>
                <FieldError errors={state.fieldErrors?.price} />
              </label>
              <label className={styles.field}>
                <span>Available spots <b aria-hidden="true">*</b></span>
                <input
                  min="1"
                  max="100000"
                  name="remainingTickets"
                  required
                  step="1"
                  type="number"
                />
                <FieldError errors={state.fieldErrors?.remainingTickets} />
              </label>
            </div>
          </section>

          {state.message && (
            <p className={styles.formMessage} role="alert">{state.message}</p>
          )}
          <div className={styles.formActions}>
            <Link className={styles.cancelLink} href="/organize">Cancel</Link>
            <button className={styles.submitButton} disabled={isPending} type="submit">
              {isPending ? "Creating event..." : "Create and publish event"}
            </button>
          </div>
          <p className={styles.requiredNote}>* Required fields</p>
        </form>
      </main>
      <SiteFooter />
    </div>
  );
}
