import { configureStore } from "@reduxjs/toolkit";
import { api } from "../../../shared/redux/api/api";

export default configureStore({
  reducer: {
    [api.reducerPath]: api.reducer,
  },
  middleware: (getDefault) => getDefault().concat(api.middleware),
});
