import CheckIcon from "../Icons/CheckIcon";
import CrossIcon from "../Icons/CrossIcon";
import Button from "../Button";
import TransactionFormFields from "./TransactionFormFields";
import { useTransactionForm } from "../../hooks/useTransactionForm";

export default function EditTransactionForm({
  transaction,
  onSave,
  onCancel,
  isSaveEditLoading,
}) {
  const form = useTransactionForm({ transaction });

  return (
    <form
      onSubmit={form.handleSubmit(onSave, onCancel)}
      onKeyDown={(e) => e.key === "Escape" && onCancel()}
      className="w-full flex flex-col gap-2"
    >
      <TransactionFormFields form={form} compact />

      <div className="flex justify-around mt-3">
        <Button
          type="submit"
          variant="icon"
          aria-label="Save"
          disabled={isSaveEditLoading}
        >
          <CheckIcon className="text-emerald-700 hover:text-emerald-400" />
        </Button>
        <Button
          type="button"
          variant="icon"
          aria-label="Cancel"
          onClick={onCancel}
          disabled={isSaveEditLoading}
        >
          <CrossIcon className="text-gray-500 hover:text-gray-700" />
        </Button>
      </div>
    </form>
  );
}
