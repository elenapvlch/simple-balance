import { useCallback, useState } from "react";
import toast from "react-hot-toast";
import {
  useGetTransactionsInfiniteQuery,
  useCreateTransactionMutation,
  useUpdateTransactionMutation,
  useDeleteTransactionMutation,
} from "../redux/api/api";
import { getErrorMessage } from "../utils/getErrorMessage";

export function useTransactions(type) {
  // state
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  // query
  const {
    data,
    isLoading,
    isFetchingNextPage,
    isError,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = useGetTransactionsInfiniteQuery(type);
  const pages = data?.pages ?? [];
  // mutations
  const [create, createState] = useCreateTransactionMutation();
  const [update, updateState] = useUpdateTransactionMutation();
  const [remove, deleteState] = useDeleteTransactionMutation();

  const retry = useCallback(
    () => (data ? fetchNextPage() : refetch()),
    [data, fetchNextPage, refetch],
  );

  const createTransaction = useCallback(
    async (payload) => {
      try {
        await create(payload).unwrap();

        setIsDialogOpen(false);
        toast.success("Transaction added");
      } catch (err) {
        toast.error(getErrorMessage(err));
        console.error(err);
      }
    },
    [create],
  );

  const startEdit = useCallback((t) => setEditingId(t.id), []);
  const cancelEdit = useCallback(() => setEditingId(null), []);

  const saveEdit = useCallback(
    async (payload) => {
      try {
        await update(payload).unwrap();

        setEditingId(null);
        toast.success("Transaction updated successfully");
      } catch (err) {
        toast.error(getErrorMessage(err));
        console.error(err);
      }
    },
    [update],
  );

  const deleteTransaction = useCallback(
    async (id) => {
      try {
        await remove(id).unwrap();

        toast.success("Transaction deleted successfully");
      } catch (err) {
        toast.error(getErrorMessage(err));
        console.error(err);
      }
    },
    [remove],
  );

  return {
    pages,
    isLoading,
    isFetchingNextPage,
    isError,
    hasNextPage: hasNextPage ?? false,
    fetchNextPage,
    retry,
    isDialogOpen,
    setIsDialogOpen,
    editingId,
    startEdit,
    cancelEdit,
    createTransaction,
    isCreating: createState.isLoading,
    saveEdit,
    updatingId: updateState.isLoading ? updateState.originalArgs?.id : null, // originalArgs = transaction.id
    deleteTransaction,
    deletingId: deleteState.isLoading ? deleteState.originalArgs : null,
  };
}
