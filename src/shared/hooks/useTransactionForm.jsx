import { useMemo, useState } from "react";
import { useAuth } from "../context/auth/useAuth";
import { useCategories } from "./useCategories";
import { transactionsValidate } from "../utils/validate";

const todayLocal = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD

export function useTransactionForm({ type, transaction }) {
  const { user } = useAuth();
  const isEdit = Boolean(transaction);
  const txType = transaction?.type ?? type;
  const [values, setValues] = useState(() => ({
    title: transaction?.title ?? "",
    amount: transaction ? String(Number(transaction.amount)) : "",
    date: transaction?.transaction_date?.slice(0, 10) ?? todayLocal(),
    note: transaction?.note ?? "",
  }));
  const [chosenCategory, setChosenCategory] = useState(undefined); // null when the user clears the select
  const [errors, setErrors] = useState({});
  const { options, isLoading, error } = useCategories(txType);

  const defaultCategory = useMemo(() => {
    if (isEdit) {
      return {
        label: transaction.category_name,
        value: transaction.category_id,
      };
    }

    return options.find((o) => o.label === "Other") ?? null;
  }, [isEdit, transaction, options]);

  const clearError = (key) =>
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const { [key]: _removed, ...rest } = prev;

      return rest;
    });

  const setField = (name) => (value) => {
    setValues((v) => ({ ...v, [name]: value }));
    clearError(name);
  };

  const changeCategory = (option) => {
    setChosenCategory(option || null);
    clearError("selectedCategory");
  };

  // user choice takes precedence over the default value
  const category =
    chosenCategory !== undefined ? chosenCategory : defaultCategory;

  const buildPayload = () => {
    const base = {
      title: values.title.trim(),
      amount: values.amount,
      date: values.date,
      note: values.note.trim(),
    };

    // If the category has not changed, do not send it. Otherwise, the backend might reject the transaction due to an inactive category
    const unchanged = isEdit && category?.value === transaction.category_id;
    const categoryFields = unchanged
      ? {}
      : {
          categoryId: category?.isCustom ? null : category?.value,
          categoryName: category?.isCustom ? category.label : null,
        };

    return isEdit
      ? { id: transaction.id, ...base, ...categoryFields }
      : {
          type: txType,
          currencyId: user.base_currency_id,
          ...base,
          ...categoryFields,
        };
  };

  const handleSubmit = (onSubmit) => (e) => {
    e.preventDefault();

    const found = transactionsValidate({
      ...values,
      selectedCategory: category,
    });

    setErrors(found);
    if (Object.keys(found).length) return;

    onSubmit(buildPayload());
  };

  return {
    values,
    setField,
    category,
    changeCategory,
    errors,
    categories: { options, isLoading, error },
    handleSubmit,
  };
}
