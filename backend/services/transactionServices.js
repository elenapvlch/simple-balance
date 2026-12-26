const knex = require("../db.js");
const ApiError = require("../errors/apiError.js");

const TRANSACTION_FIELDS = [
  "t.id",
  "t.user_id",
  "t.type",
  "t.amount",
  "t.transaction_date",
  "t.title",
  "t.note",
  "t.currency_id",
  "t.category_id",
  "c.code as currency_code",
  "cat.name as category_name",
];

const visibleToUser = (userId) => (qb) =>
  qb.where("user_id", userId).orWhereNull("user_id");

const resolveCategoryId = async (
  trx,
  { userId, type, categoryId, categoryName },
) => {
  if (categoryId) {
    const cat = await trx("categories")
      .where({ id: categoryId, type, is_active: true })
      .andWhere(visibleToUser(userId))
      .first();

    if (!cat) throw ApiError.badRequest("Invalid category");

    return cat.id;
  }

  const find = () =>
    trx("categories")
      .where({ type })
      .whereRaw("lower(name) = lower(?)", [categoryName])
      .andWhere(visibleToUser(userId))
      .orderByRaw("user_id IS NULL DESC")
      .first();

  let cat = await find();

  if (!cat) {
    await trx.raw(
      `INSERT INTO categories (name, type, user_id, is_active)
       VALUES (?, ?, ?, true) ON CONFLICT DO NOTHING`,
      [categoryName, type, userId],
    );

    cat = await find();
  }

  if (!cat.is_active) {
    await trx("categories").where({ id: cat.id }).update({ is_active: true });
  }

  return cat.id;
};

const addUserTransaction = ({
  userId,
  type,
  amount,
  currencyId,
  categoryId,
  categoryName,
  date,
  title,
  note,
}) =>
  knex.transaction(async (trx) => {
    const resolvedCategoryId = await resolveCategoryId(trx, {
      userId,
      type,
      categoryId,
      categoryName,
    });

    await trx("transactions")
      .insert({
        user_id: userId,
        type,
        amount,
        currency_id: currencyId,
        category_id: resolvedCategoryId,
        transaction_date: date,
        title,
        note,
      })
      .returning("id");

    return;
  });

const getUserTransactionsByMonth = async ({ userId, type, before }) => {
  const scope = () =>
    knex("transactions as t").where({ "t.user_id": userId, "t.type": type });

  const { month } = await scope()
    .modify(
      (qb) => before && qb.where("t.transaction_date", "<", `${before}-01`),
    )
    .select(knex.raw(`to_char(max(t.transaction_date), 'YYYY-MM') as month`))
    .first();

  if (!month) return { month: null, transactions: [], nextBefore: null };

  const start = `${month}-01`;

  const transactions = await scope()
    .join("currencies as c", "t.currency_id", "c.id")
    .join("categories as cat", "t.category_id", "cat.id")
    .whereRaw(
      `t.transaction_date >= ?::date
       AND t.transaction_date < (?::date + interval '1 month')`,
      [start, start],
    )
    .select([...TRANSACTION_FIELDS])
    .orderBy("t.transaction_date", "desc")
    .orderBy("t.id", "desc");

  const older = await scope()
    .where("t.transaction_date", "<", start)
    .first("t.id");

  return { month, transactions, nextBefore: older ? month : null };
};

const deleteUserTransaction = async ({ transactionId, userId }) => {
  await knex("transactions")
    .where({ id: transactionId, user_id: userId })
    .del();

  return;
};

const updateUserTransaction = ({
  transactionId,
  userId,
  amount,
  categoryId,
  categoryName,
  date,
  title,
  note,
}) =>
  knex.transaction(async (trx) => {
    const existing = await trx("transactions")
      .where({ id: transactionId, user_id: userId })
      .first();
    if (!existing) throw ApiError.notFound("Transaction not found");

    const resolvedCategoryId =
      categoryId || categoryName
        ? await resolveCategoryId(trx, {
            userId,
            type: existing.type,
            categoryId,
            categoryName,
          })
        : undefined;

    const updateData = Object.fromEntries(
      Object.entries({
        amount,
        category_id: resolvedCategoryId,
        transaction_date: date,
        title,
        note: note === undefined ? undefined : note.trim() || null,
      }).filter(([, v]) => v !== undefined),
    );

    if (!Object.keys(updateData).length) {
      throw ApiError.badRequest("No fields to update");
    }

    updateData.updated_at = trx.fn.now();

    await trx("transactions")
      .where({ id: transactionId, user_id: userId })
      .update(updateData);

    return;
  });

const getMonthStats = async ({ userId, type, month }) => {
  const TOP_CATEGORIES = 6;
  const start = `${month}-01`;

  const [totals, breakdown, older, newer] = await Promise.all([
    knex.raw(
      `
      SELECT
        COALESCE(SUM(amount) FILTER (
          WHERE transaction_date >= ?::date
            AND transaction_date <  (?::date + interval '1 month')), 0) AS current,
        COALESCE(SUM(amount) FILTER (
          WHERE transaction_date <  ?::date), 0) AS previous
      FROM transactions
      WHERE user_id = ? AND type = ?
        AND transaction_date >= (?::date - interval '1 month')
        AND transaction_date <  (?::date + interval '1 month')
      `,
      [start, start, start, userId, type, start, start],
    ),

    knex.raw(
      `
      WITH by_cat AS (
        SELECT cat.id, cat.name,
               SUM(t.amount) AS total,
               COUNT(t.id)   AS count,
               ROW_NUMBER() OVER (ORDER BY SUM(t.amount) DESC, cat.id) AS rn
        FROM transactions t
        JOIN categories cat ON cat.id = t.category_id
        WHERE t.user_id = ? AND t.type = ?
          AND t.transaction_date >= ?::date
          AND t.transaction_date <  (?::date + interval '1 month')
        GROUP BY cat.id, cat.name
      )
      SELECT id, name, total, count, 0 AS is_rest, rn AS sort
      FROM by_cat WHERE rn <= ?
      UNION ALL
      SELECT NULL, 'Others', SUM(total), SUM(count), 1, ?::int + 1
      FROM by_cat WHERE rn > ?
      HAVING COUNT(*) > 0
      ORDER BY sort
      `,
      [
        userId,
        type,
        start,
        start,
        TOP_CATEGORIES,
        TOP_CATEGORIES,
        TOP_CATEGORIES,
      ],
    ),

    knex("transactions")
      .where({ user_id: userId, type })
      .where("transaction_date", "<", start)
      .first("id"),

    knex("transactions")
      .where({ user_id: userId, type })
      .whereRaw("transaction_date >= (?::date + interval '1 month')", [start])
      .first("id"),
  ]);

  const { current, previous } = totals.rows[0];

  return {
    month,
    total: Number(current),
    previousTotal: Number(previous),
    hasOlder: Boolean(older),
    hasNewer: Boolean(newer),
    categories: breakdown.rows.map((r) => ({
      id: r.id, // null for "Others"
      name: r.name,
      total: Number(r.total),
      count: Number(r.count),
      isRest: r.is_rest === 1,
    })),
  };
};

// TODO: dashboard service
const getData = async (userId) => {
  const user = await knex("users")
    .join("currencies", "users.base_currency_id", "currencies.id")
    .where("users.id", userId)
    .select("currencies.id as currency_id", "currencies.code as code")
    .first();

  const baseCurrencyCode = user.code;

  const totals = await knex("transactions")
    .where({ user_id: userId })
    .first(
      knex.raw(`
      COALESCE(SUM(CASE WHEN type = 'INCOME'  THEN amount ELSE 0 END), 0) as total_income,
      COALESCE(SUM(CASE WHEN type = 'EXPENSE' THEN amount ELSE 0 END), 0) as total_expense
    `),
    );

  const totalIncome = Number(totals.total_income);
  const totalExpense = Number(totals.total_expense);
  const totalBalance = totalIncome - totalExpense;

  const date30DaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const last30DaysTransactionsByCategory = await knex("transactions as t")
    .join("categories as c", "c.id", "t.category_id")
    .where("t.user_id", userId)
    .andWhere("t.transaction_date", ">=", date30DaysAgo)
    .select("t.type", "t.category_id", "c.name as category_name")
    .sum("t.amount as amount")
    .groupBy("t.type", "t.category_id", "c.name");

  const last30DaysIncomeByCategory = [];
  const last30DaysExpenseByCategory = [];

  last30DaysTransactionsByCategory.forEach((row) => {
    const item = {
      amount: row.amount,
      category_name: row.category_name,
    };

    if (row.type === "INCOME") {
      last30DaysIncomeByCategory.push(item);
    } else {
      last30DaysExpenseByCategory.push(item);
    }
  });

  const last30DaysTransactions = await knex("transactions as t")
    .join("categories as c", "c.id", "t.category_id")
    .where("t.user_id", userId)
    .andWhere("t.transaction_date", ">=", date30DaysAgo)
    .select(
      "t.id",
      "t.type",
      "t.amount",
      "t.transaction_date",
      "t.title",
      "t.currency_id",
      "t.category_id",
      "c.name as category_name",
    )
    .orderBy("t.transaction_date", "desc")
    .orderBy("t.id", "desc");

  const last30DaysIncomeTransactions = last30DaysTransactions
    .filter((t) => t.type === "INCOME")
    .slice(0, 5)
    .map((t) => ({
      id: t.id,
      type: t.type,
      amount: t.amount,
      date: t.transaction_date,
      title: t.title,
      category_name: t.category_name,
      currency_code: baseCurrencyCode,
    }));

  const last30DaysExpenseTransactions = last30DaysTransactions
    .filter((t) => t.type !== "INCOME")
    .slice(0, 5)
    .map((t) => ({
      id: t.id,
      type: t.type,
      amount: t.amount,
      date: t.transaction_date,
      title: t.title,
      category_name: t.category_name,
      currency_code: baseCurrencyCode,
    }));

  const last5Transactions = await knex("transactions as t")
    .join("categories as c", "c.id", "t.category_id")
    .where({ "t.user_id": userId })
    .select(
      "t.id",
      "t.type",
      "t.amount",
      "t.transaction_date",
      "t.title",
      "t.currency_id",
      "t.category_id",
      "c.name as category_name",
    )
    .orderBy("t.transaction_date", "desc")
    .orderBy("t.id", "desc")
    .limit(5);

  const last5TransactionsAllTime = last5Transactions.map((t) => ({
    ...t,
    amount: t.amount,
    currency_code: baseCurrencyCode,
  }));

  return {
    total: {
      totalBalance,
      totalIncome,
      totalExpense,
      recentTransactions: last5TransactionsAllTime,
    },
    last30Days: {
      incomeByCategory: last30DaysIncomeByCategory,
      expenseByCategory: last30DaysExpenseByCategory,
      incomeTransactions: last30DaysIncomeTransactions,
      expenseTransactions: last30DaysExpenseTransactions,
    },
    code: { baseCurrencyCode },
  };
};

const getAllCategories = async (type) => {
  const categories = await knex("categories")
    .where({ type })
    .select("id", "name", "type", "user_id");

  return categories;
};

module.exports = {
  addUserTransaction,
  getUserTransactionsByMonth,
  deleteUserTransaction,
  updateUserTransaction,
  getMonthStats,
  getData,
  getAllCategories,
};
