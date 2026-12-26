import TransactionsLayout from "../shared/ui/Layouts/TransactionsLayout";
import { useTransactions } from "../shared/hooks/useTransactions";

const CONFIG = {
  EXPENSE: { title: "Expense transactions", label: "expense" },
  INCOME: { title: "Income transactions", label: "income" },
};

export default function TransactionsPage({ type }) {
  const tx = useTransactions(type);
  const { title, label } = CONFIG[type];

  return <TransactionsLayout type={type} title={title} label={label} tx={tx} />;
}
