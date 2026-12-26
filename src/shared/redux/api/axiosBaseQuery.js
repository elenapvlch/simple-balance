import axiosInstance from "../../utils/axiosInstance";

export const axiosBaseQuery =
  () =>
  async ({ url, method = "GET", data, params }, { signal }) => {
    try {
      const res = await axiosInstance({ url, method, data, params, signal });

      return { data: res.data };
    } catch (err) {
      return {
        error: {
          status: err.response?.status,
          data: err.response?.data,
          message: err.message,
        },
      };
    }
  };
