import { memo } from "react";
import Card from "../Card";
import EditTransactionForm from "./EditTransactionForm";
import TransactionCard from "./TransactionCard";

function TransactionItem({
  transaction,
  isEditing,
  onDelete,
  onEdit,
  onSaveEdit,
  onCancelEdit,
  isDeleteLoading,
  isSaveEditLoading,
}) {
  return (
    <Card>
      {isEditing ? (
        <EditTransactionForm
          transaction={transaction}
          onSave={onSaveEdit}
          onCancel={onCancelEdit}
          isSaveEditLoading={isSaveEditLoading}
        />
      ) : (
        <TransactionCard
          transaction={transaction}
          onDelete={onDelete}
          onEdit={onEdit}
          isDeleteLoading={isDeleteLoading}
        />
      )}
    </Card>
  );
}

export default memo(TransactionItem);
