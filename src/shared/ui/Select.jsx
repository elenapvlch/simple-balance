import CreatableSelect from "react-select/creatable";

const classNames = {
  control: ({ isFocused }) =>
    `w-full h-9 px-2 border rounded-md transition duration-150 ${
      isFocused ? "border-sky-500 ring-2 ring-sky-500" : "border-gray-400"
    }`,
  valueContainer: () => "p-0",
  input: () => "m-0 p-0 text-sm text-cyan-950",
  placeholder: () => "text-sm text-gray-400",
  singleValue: () => "text-sm text-cyan-950",
  indicatorsContainer: () => "h-full",
  dropdownIndicator: () => "text-gray-500 hover:text-gray-700",
  clearIndicator: () => "text-gray-500",
  menu: () => "mt-1 rounded-md border border-gray-300 bg-white shadow-lg",
  option: ({ isFocused, isSelected }) =>
    `px-3 py-2 cursor-pointer ${
      isSelected
        ? "bg-sky-500 text-white"
        : isFocused
          ? "bg-sky-100"
          : "bg-white"
    }`,
};

const getNewOptionData = (inputValue, optionLabel) => ({
  label: optionLabel.trim(),
  value: inputValue.trim(),
  isCustom: true,
});

export default function Select({ value, onChange, options, isLoading, id }) {
  return (
    <CreatableSelect
      inputId={id}
      isClearable
      unstyled
      value={value}
      onChange={onChange}
      options={options}
      isLoading={isLoading}
      getNewOptionData={getNewOptionData}
      classNames={classNames}
    />
  );
}
