import { useState, useEffect } from "react";
import { getErrorMessage } from "../utils/getErrorMessage";

// TODO: remove
export function useOptions({ queryKey, queryFn, defaultOption }) {
  const [selectedOption, setSelectedOption] = useState(null);
  const [allOptions, setAllOptions] = useState([]);
  const [isOptionsLoading, setIsOptionsLoading] = useState(true);
  const [optionsApiError, setOptionsApiError] = useState("");

  useEffect(() => {
    let didCancel = false;

    const getOptions = async () => {
      setIsOptionsLoading(true);
      setOptionsApiError("");

      try {
        const result = await queryFn();

        if (didCancel) return;

        const normalizedOptions = (result ?? []).map((option) => ({
          label: option.name,
          value: option.id,
        }));

        setAllOptions(normalizedOptions);

        const option =
          normalizedOptions.find((o) => o.value === defaultOption) ??
          normalizedOptions.find((o) => o.label === defaultOption) ??
          null;

        setSelectedOption(option);
      } catch (err) {
        if (didCancel) return;
        console.error(err);
        setOptionsApiError(
          getErrorMessage(err, "Options not loaded. Please try again"),
        );
      } finally {
        setIsOptionsLoading(false);
      }
    };

    getOptions();

    return () => {
      didCancel = true;
    };
  }, [...queryKey]);

  return {
    selectedOption,
    setSelectedOption,
    allOptions,
    isOptionsLoading,
    optionsApiError,
  };
}
