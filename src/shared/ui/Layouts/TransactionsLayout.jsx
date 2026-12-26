import { useEffect, useRef } from "react";
import CreateTransactionForm from "../Transactions/CreateTransactionForm";
import TransactionItem from "../Transactions/TransactionItem";
import TransactionsStats from "../Transactions/TransactionsStats";
import Button from "../Button";
import DialogModal from "../DialogModal";
import Card from "../Card";
import EmptyCard from "../Transactions/EmptyCard";
import Loader from "../Loader";
import dayjs from "dayjs";

export default function TransactionsLayout({ type, title, label, tx }) {
  const {
    pages,
    isLoading,
    isFetchingNextPage,
    isError,
    hasNextPage,
    fetchNextPage,
    retry,
    isDialogOpen,
    setIsDialogOpen,
    editingId,
    startEdit,
    cancelEdit,
    createTransaction,
    isCreating,
    saveEdit,
    updatingId,
    deleteTransaction,
    deletingId,
  } = tx;
  const isEmpty = !isLoading && !isError && pages[0]?.transactions.length === 0;

  // infinity scroll
  const sentinelRef = useRef(null);
  const canLoadMore =
    hasNextPage && !isFetchingNextPage && !isLoading && !isError;

  useEffect(() => {
    const node = sentinelRef.current;

    if (!node || !canLoadMore) return;

    const observer = new IntersectionObserver(
      (entries) => entries[0].isIntersecting && fetchNextPage(),
      { rootMargin: "200px" },
    );

    observer.observe(node);

    return () => observer.disconnect();
  }, [canLoadMore, fetchNextPage]);

  return (
    <>
      <div className="flex flex-col gap-4 mb-6 sm:flex-row sm:justify-between">
        <div>
          <h2 className="text-3xl text-emerald-800">{title}</h2>
          <p className="text-xs md:text-sm text-cyan-900 mt-1">
            Transaction overview: List & Last 10 Transactions Chart
          </p>
        </div>
        <Button onClick={() => setIsDialogOpen(true)} variant="primary">
          Add Transaction
        </Button>
      </div>

      <DialogModal
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        title={`New ${label}`}
      >
        {
          <CreateTransactionForm
            type={type}
            onCreate={createTransaction}
            isCreating={isCreating}
          />
        }
      </DialogModal>

      <div className="flex flex-col lg:flex-row gap-5">
        <Card className="flex-1 h-fit min-h-90 mt-1">
          {isEmpty ? (
            <EmptyCard text="Add your first transaction to see the chart" />
          ) : (
            <TransactionsStats type={type} />
          )}
        </Card>

        <div className="flex flex-col flex-1 lg:min-h-0">
          <div className="flex flex-col gap-5 lg:min-h-0 lg:max-h-[80vh] lg:overflow-y-auto lg:scroll-smooth">
            {isLoading ? (
              <div className="flex items-center justify-center min-h-77.5">
                <Loader className="w-6 h-6" />
              </div>
            ) : isEmpty ? (
              <Card className="mt-1">
                <EmptyCard text="Add your first transaction to see the list" />
              </Card>
            ) : (
              <>
                {(pages ?? []).map((page) => (
                  <section key={page.month}>
                    {!isEmpty && (
                      <h3 className="text-lg font-medium text-slate-900 mb-2 mt-1">
                        {dayjs(`${page.month}-01`).format("MMMM YYYY")}
                      </h3>
                    )}
                    <div className="flex flex-col gap-3">
                      {page.transactions.map((t) => (
                        <TransactionItem
                          key={t.id}
                          transaction={t}
                          isEditing={editingId === t.id}
                          onDelete={deleteTransaction}
                          onEdit={startEdit}
                          onSaveEdit={saveEdit}
                          onCancelEdit={cancelEdit}
                          isDeleteLoading={deletingId === t.id}
                          isSaveEditLoading={updatingId === t.id}
                        />
                      ))}
                    </div>
                  </section>
                ))}
              </>
            )}

            <div
              ref={sentinelRef}
              className="flex justify-center items-center min-h-6"
              aria-live="polite"
            >
              {isFetchingNextPage && (
                <div className="flex flex-col items-center gap-1">
                  <p className="text-gray-300 text-xs">
                    Loading more transactions...
                  </p>
                  <Loader className="w-4 h-4" />
                </div>
              )}

              {isError && (
                <div className="flex items-center justify-center min-h-77.5">
                  <Button variant="secondary" onClick={retry}>
                    Failed to load. Retry
                  </Button>
                </div>
              )}

              {!hasNextPage &&
                !isLoading &&
                !isError &&
                pages.at(-1)?.transactions.length > 0 && (
                  <p className="text-gray-300 text-xs">No more transactions</p>
                )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
