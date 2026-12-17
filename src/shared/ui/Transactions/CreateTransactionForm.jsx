import Button from "../Button";
import TransactionFormFields from "./TransactionFormFields";
import { useTransactionForm } from "../../hooks/useTransactionForm";

export default function CreateTransactionForm({ type, onCreate, isCreating }) {
  const form = useTransactionForm({ type });

  return (
    <form
      onSubmit={form.handleSubmit(onCreate)}
      className="flex flex-col gap-3"
    >
      <TransactionFormFields form={form} />

      <div className="mt-4 mx-auto flex gap-2">
        <Button type="submit" variant="primary" disabled={isCreating}>
          {isCreating ? "Saving..." : "Add transaction"}
        </Button>
      </div>
    </form>
  );
}
