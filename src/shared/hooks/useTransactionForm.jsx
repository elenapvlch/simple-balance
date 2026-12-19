import { useMemo, useState } from "react";
import { useAuth } from "../context/auth/useAuth";
import { useGetCategoriesQuery } from "../redux/api/api";
import { transactionsValidate } from "../utils/validate";
import { getErrorMessage } from "../utils/getErrorMessage";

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
  const { data: options, isLoading, error } = useGetCategoriesQuery(txType);

  const defaultCategory = useMemo(() => {
    if (isEdit) {
      return {
        label: transaction.category_name,
        value: transaction.category_id,
      };
    }

    return options?.find((o) => o.label === "Other") ?? null;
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

  // snapshot of initial values
  const [initial] = useState(() => ({
    title: transaction?.title ?? "",
    amount: transaction ? Number(transaction.amount) : null,
    date: transaction?.transaction_date?.slice(0, 10) ?? "",
    note: transaction?.note ?? "",
  }));

  // user choice takes precedence over the default value
  const category =
    chosenCategory !== undefined ? chosenCategory : defaultCategory;

  const buildCreatePayload = () => ({
    type: txType,
    currencyId: user.base_currency_id,
    title: values.title.trim(),
    amount: values.amount,
    date: values.date,
    note: values.note.trim(),
    categoryId: category?.isCustom ? null : category?.value,
    categoryName: category?.isCustom ? category.label : null,
  });

  const buildPatchPayload = () => {
    const patch = {};
    const title = values.title.trim();
    const note = values.note.trim();

    if (title !== initial.title) patch.title = title;
    if (Number(values.amount) !== initial.amount) patch.amount = values.amount; // Number(): "12.5" and "12.50" do not include changes
    if (values.date !== initial.date) patch.date = values.date;
    if (note !== initial.note) patch.note = note;
    if (category?.value !== transaction.category_id) {
      patch.categoryId = category?.isCustom ? null : category?.value;
      if (category?.isCustom) patch.categoryName = category.label;
    }

    return patch;
  };

  const handleSubmit = (onSubmit, onNoChanges) => (e) => {
    e.preventDefault();

    const found = transactionsValidate({
      ...values,
      selectedCategory: category,
    });

    setErrors(found);
    if (Object.keys(found).length) return;

    if (!isEdit) return onSubmit(buildCreatePayload());

    const patch = buildPatchPayload();
    if (Object.keys(patch).length === 0) return onNoChanges?.();

    onSubmit({ id: transaction.id, ...patch });
  };

  return {
    values,
    setField,
    category,
    changeCategory,
    errors,
    categories: {
      options,
      isLoading,
      error: error
        ? getErrorMessage(error, "Options not loaded. Please try again")
        : "",
    },
    handleSubmit,
  };
}
