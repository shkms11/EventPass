import { configureStore } from "@reduxjs/toolkit";
import eventBrowserReducer from "./event-browser-slice";
import uiReducer from "./ui-slice";

export const makeStore = () =>
  configureStore({
    reducer: {
      eventBrowser: eventBrowserReducer,
      ui: uiReducer,
    },
  });

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];