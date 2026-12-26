import Input from "../Input";
import Select from "../Select";

const FieldError = ({ children }) =>
  children ? (
    <p className="text-red-500 italic text-xs mt-1">{children}</p>
  ) : null;

export default function TransactionFormFields({ form, compact = false }) {
  const { values, setField, category, changeCategory, errors, categories } =
    form;
  const label = (text) => (compact ? undefined : text);

  return (
    <div
      className={compact ? "grid gap-2 sm:grid-cols-2" : "flex flex-col gap-3"}
    >
      <div>
        <Input
          value={values.title}
          onChange={setField("title")}
          label={label("Title")}
          placeholder={compact ? "Title" : "Add title"}
        />
        <FieldError>{errors.title}</FieldError>
      </div>

      <div>
        <Input
          value={values.amount}
          onChange={setField("amount")}
          type="number"
          label={label("Amount")}
          placeholder="0.00"
          step="0.01"
        />
        <FieldError>{errors.amount}</FieldError>
      </div>

      <div>
        {!compact && (
          <label
            htmlFor="category"
            className="text-xs font-medium text-cyan-900"
          >
            Select category
          </label>
        )}
        <Select
          id="category"
          value={category}
          onChange={changeCategory}
          options={categories.options}
          isLoading={categories.isLoading}
        />
        <FieldError>{errors.selectedCategory}</FieldError>
        <FieldError>{categories.error}</FieldError>
      </div>

      <div>
        <Input
          value={values.date}
          onChange={setField("date")}
          type="date"
          label={label("Select date")}
        />
        <FieldError>{errors.date}</FieldError>
      </div>

      <div className={compact ? "sm:col-span-2" : undefined}>
        <Input
          value={values.note}
          onChange={setField("note")}
          label={label("Note")}
          placeholder={compact ? "Note" : undefined}
          isMultiline
          rows={2}
        />
      </div>
    </div>
  );
}
