import dayjs from "dayjs";

export const authValidate = (values) => {
  const errors = {};
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const { selectedCurrency, userName, email, password } = values;

  if ("selectedCurrency" in values && !selectedCurrency) {
    errors.selectedCurrency = "Currency is required";
  }

  if ("userName" in values) {
    if (!userName.trim()) {
      errors.userName = "User name is required";
    } else if (userName.length > 100) {
      errors.userName = "User name must be no more than 100 characters long";
    }
  }

  if ("email" in values && !emailRegex.test(email)) {
    errors.email = "Please enter a valide email address";
  }

  if ("password" in values) {
    if (!password) {
      errors.password = "Password is required";
    } else if (password.length < 6 || password.length > 128) {
      errors.password = "Password length must be between 6 and 128 characters";
    }
  }

  return errors;
};

export const transactionsValidate = (values) => {
  const errors = {};

  if ("title" in values) {
    const title = values.title?.trim();
    if (!title) {
      errors.title = "Title is required";
    } else if (title.length > 200) {
      errors.title = "Title must be no more than 200 characters long";
    }
  }

  if ("amount" in values) {
    const raw = String(values.amount ?? "").trim();
    const num = Number(raw);
    if (!raw || !Number.isFinite(num) || num <= 0) {
      errors.amount = "Amount must be greater than 0";
    } else if (!/^\d{1,12}(\.\d{1,8})?$/.test(raw)) {
      errors.amount = "Too many digits";
    }
  }

  if ("selectedCategory" in values && !values.selectedCategory) {
    errors.selectedCategory = "Category is required";
  }

  if ("date" in values) {
    if (!values.date) errors.date = "Date is required";
    else if (values.date < "1970-01-01" || values.date > "2100-01-01")
      errors.date = "Date is out of range";
  }

  return errors;
};

export const exchangeRatesValidate = (values, targetCurrencies = []) => {
  const errors = {};
  const { selectedBaseCurrency, date, rates } = values;

  if ("selectedBaseCurrency" in values && !selectedBaseCurrency) {
    errors.selectedBaseCurrency = "Base currency is required";
  }

  if ("date" in values) {
    if (!date) {
      errors.date = "Date is required";
    } else if (dayjs(date).isAfter(dayjs(), "day")) {
      errors.date = "Future dates are not allowed";
    }
  }

  targetCurrencies.forEach((currency) => {
    const currencyCode = currency.value;
    const rate = rates[currencyCode];

    if (
      rate === undefined ||
      rate === "" ||
      isNaN(rate) ||
      parseFloat(rate) <= 0
    ) {
      errors[currencyCode] = "Rate must be a number greater than 0";
    }
  });

  return errors;
};

export const newsValidate = (values) => {
  const errors = {};
  const { title, content } = values;

  if ("title" in values) {
    if (!title.trim()) {
      errors.title = "Title is required";
    } else if (title.length > 255) {
      errors.title = "Title must be no more than 255 characters long";
    }
  }

  if ("content" in values) {
    if (!content.trim()) {
      errors.content = "Content is required";
    }
  }

  return errors;
};

export const clearFieldError = (field, setValidateErrors) => {
  setValidateErrors((prev) => ({ ...prev, [field]: "" }));
};
