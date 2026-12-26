import { createApi } from "@reduxjs/toolkit/query/react";
import { axiosBaseQuery } from "./axiosBaseQuery";
import { API_PATHS } from "../../utils/apiPaths";

const LIST_TAG = { type: "Transactions", id: "LIST" };

export const api = createApi({
  reducerPath: "api",
  baseQuery: axiosBaseQuery(),
  tagTypes: ["Transactions", "Categories"],
  endpoints: (build) => ({
    // queries
    getTransactions: build.infiniteQuery({
      infiniteQueryOptions: {
        initialPageParam: undefined, // first page without a cursor
        getNextPageParam: (lastPage) => lastPage.nextBefore ?? undefined,
      },
      query: ({ queryArg: type, pageParam }) => ({
        url: API_PATHS.TRANSACTIONS.GET_TRANSACTIONS,
        params: { type, before: pageParam },
      }),
      providesTags: [LIST_TAG],
    }),

    getCategories: build.query({
      query: (type) => ({
        url: API_PATHS.TRANSACTIONS.GET_CATEGORIES_BY_TYPE(type),
      }),
      transformResponse: (rows) =>
        rows.map((c) => ({ label: c.name, value: c.id })),
      providesTags: ["Categories"],
    }),

    getMonthStats: build.query({
      query: ({ type, month }) => ({
        url: API_PATHS.TRANSACTIONS.MONTHS_STATS,
        params: { type, month },
      }),
      providesTags: [LIST_TAG],
    }),

    // mutations
    createTransaction: build.mutation({
      query: (data) => ({
        url: API_PATHS.TRANSACTIONS.ADD_TRANSACTION,
        method: "POST",
        data,
      }),
      invalidatesTags: (_res, _err, arg) => [
        LIST_TAG,
        ...(arg.categoryName ? ["Categories"] : []),
      ],
    }),

    updateTransaction: build.mutation({
      query: ({ id, ...body }) => ({
        url: API_PATHS.TRANSACTIONS.TRANSACTIONS_BY_ID(id),
        method: "PATCH",
        data: body,
      }),
      invalidatesTags: (_res, _err, arg) => [
        LIST_TAG,
        ...(arg.categoryName ? ["Categories"] : []),
      ],
    }),

    deleteTransaction: build.mutation({
      query: (id) => ({
        url: API_PATHS.TRANSACTIONS.TRANSACTIONS_BY_ID(id),
        method: "DELETE",
      }),
      invalidatesTags: [LIST_TAG],
    }),
  }),
});

export const {
  useGetTransactionsInfiniteQuery,
  useCreateTransactionMutation,
  useUpdateTransactionMutation,
  useDeleteTransactionMutation,
  useGetMonthStatsQuery,
  useGetCategoriesQuery,
} = api;
