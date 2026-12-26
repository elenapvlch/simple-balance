const {
  addUserTransaction,
  getUserTransactionsByMonth,
  deleteUserTransaction,
  updateUserTransaction,
  getMonthStats,
  getData,
  getAllCategories,
} = require("../services/transactionServices.js");
const ApiError = require("../errors/apiError.js");

const addTransaction = async (req, res, next) => {
  const userId = req.user.id;
  const {
    type,
    amount,
    currencyId,
    categoryId,
    categoryName,
    date,
    title,
    note,
  } = req.body;

  if (
    !type ||
    !amount ||
    !currencyId ||
    !date ||
    !title?.trim() ||
    (!categoryId && !categoryName?.trim())
  ) {
    return next(
      ApiError.badRequest(
        "Required fields: type, amount, currency, date, title and categoryId or categoryName",
      ),
    );
  }

  try {
    await addUserTransaction({
      userId,
      type,
      amount,
      currencyId,
      categoryId,
      categoryName: categoryName?.trim(),
      date,
      title: title.trim(),
      note: note?.trim(),
    });

    return res.status(201).send();
  } catch (err) {
    next(err);
  }
};

const getTransactions = async (req, res, next) => {
  const userId = req.user.id;
  const { type, before } = req.query;
  const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

  if (!type) {
    return next(ApiError.badRequest("Type is required field"));
  }

  if (before && !MONTH_RE.test(before)) {
    return next(ApiError.badRequest("Invalid cursor"));
  }

  try {
    const result = await getUserTransactionsByMonth({ userId, type, before });

    return res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};

const deleteTransaction = async (req, res, next) => {
  const transactionId = req.params.id;
  const userId = req.user.id;

  try {
    await deleteUserTransaction({
      transactionId,
      userId,
    });

    return res.status(204).send();
  } catch (err) {
    next(err);
  }
};

const updateTransaction = async (req, res, next) => {
  const transactionId = req.params.id;
  const userId = req.user.id;
  const { title, amount, categoryId, categoryName, date, note } = req.body;

  try {
    await updateUserTransaction({
      transactionId,
      userId,
      title: title?.trim(),
      amount,
      categoryId,
      categoryName: categoryName?.trim(),
      date,
      note: note?.trim(),
    });

    return res.status(204).send();
  } catch (err) {
    next(err);
  }
};

const monthStats = async (req, res, next) => {
  const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
  const TYPES = ["INCOME", "EXPENSE"];

  try {
    const { type, month } = req.query;
    if (!TYPES.includes(type)) throw ApiError.badRequest("Invalid type");
    if (!MONTH_RE.test(month)) throw ApiError.badRequest("Invalid month");

    const result = await getMonthStats({ userId: req.user.id, type, month });

    return res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};

// TODO: move to dashboard
const getDashboardData = async (req, res, next) => {
  const userId = req.user.id;

  try {
    const data = await getData(userId);

    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
};

const getCategories = async (req, res, next) => {
  const { type } = req.query;

  if (!type) {
    return next(ApiError.badRequest("Type is required field"));
  }

  try {
    const categories = await getAllCategories(type);

    return res.status(200).json(categories);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  addTransaction,
  getTransactions,
  deleteTransaction,
  updateTransaction,
  monthStats,
  getDashboardData,
  getCategories,
};
