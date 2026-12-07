import { describe, expect, it } from "vitest";
import reducer, { setBrowseState, setCategory, setQuery } from "./event-browser-slice";

describe("event browser state", () => {
  it("resets pagination when search or category filters change", () => {
    let state = reducer(
      undefined,
      setBrowseState({
        query: "",
        category: "All events",
        page: 3,
      }),
    );

    state = reducer(state, setCategory("Outdoors"));
    expect(state.filters).toMatchObject({ category: "Outdoors", page: 1 });

    state = reducer(state, setBrowseState({ ...state.filters, page: 2 }));
    state = reducer(state, setQuery("yoga"));
    expect(state.filters).toMatchObject({ query: "yoga", page: 1 });
  });
});
