import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { EventCategory } from "@/features/events/data/events";

export interface EventBrowserFilters {
  query: string;
  category: EventCategory | "All events";
  page: number;
}

interface EventBrowserState {
  filters: EventBrowserFilters;
  initialized: boolean;
}

const initialState: EventBrowserState = {
  filters: {
    query: "",
    category: "All events",
    page: 1,
  },
  initialized: false,
};

const eventBrowserSlice = createSlice({
  name: "eventBrowser",
  initialState,
  reducers: {
    setBrowseState(_state, action: PayloadAction<EventBrowserFilters>) {
      return { filters: action.payload, initialized: true };
    },
    setQuery(state, action: PayloadAction<string>) {
      state.filters.query = action.payload;
      state.filters.page = 1;
      state.initialized = true;
    },
    setCategory(
      state,
      action: PayloadAction<EventBrowserFilters["category"]>,
    ) {
      state.filters.category = action.payload;
      state.filters.page = 1;
      state.initialized = true;
    },
    setPage(state, action: PayloadAction<number>) {
      state.filters.page = Math.max(1, action.payload);
      state.initialized = true;
    },
  },
});

export const { setBrowseState, setCategory, setPage, setQuery } =
  eventBrowserSlice.actions;
export default eventBrowserSlice.reducer;
