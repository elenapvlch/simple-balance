import { useGetCategoriesQuery } from "../redux/api/api";
import { getErrorMessage } from "../utils/getErrorMessage";

export function useCategories(type) {
  const { data, isLoading, error } = useGetCategoriesQuery(type);

  return {
    options: data ?? [],
    isLoading,
    error: error
      ? getErrorMessage(error, "Options not loaded. Please try again")
      : "",
  };
}
