const knex = require("../db.js");
const ApiError = require("../errors/apiError.js");

const getAllUsers = async () => {
  const allUsers = await knex("users").select(
    "id",
    "email",
    "user_name",
    "profile_image_url",
    "user_role",
    "base_currency_id",
  );

  return allUsers;
};

const createNews = async ({ userId, title, content }) => {
  const [newPost] = await knex("news")
    .insert({
      title,
      content,
      author_id: userId,
    })
    .returning(["id", "title", "content", "created_at", "author_id"]);

  return newPost;
};

const deleteNewsById = async (id) => {
  const deletedCount = await knex("news").where({ id }).del();

  if (!deletedCount || deletedCount === 0) {
    throw ApiError.notFound("News not found");
  }

  return deletedCount;
};

const updateNewsById = async ({ newsId, title, content }) => {
  const news = await knex("news").where({ id: newsId }).first();

  if (!news) {
    throw ApiError.notFound("News not found");
  }

  const updateData = Object.fromEntries(
    Object.entries({
      title,
      content,
    }).filter(([, value]) => value !== undefined),
  );

  if (Object.keys(updateData).length === 0) {
    throw ApiError.badRequest("No fields to update");
  }

  const [updatedNews] = await knex("news")
    .where({ id: newsId })
    .update(updateData)
    .returning(["id", "title", "content", "created_at", "author_id"]);

  return updatedNews;
};

const addRates = async ({ baseCurrencyId, date, rates, userId }) => {
  const dataToInsert = rates.map(({ targetCurrencyId, value }) => ({
    base_currency_id: baseCurrencyId,
    target_currency_id: targetCurrencyId,
    rate: value,
    rate_date: date,
    updated_by: userId,
  }));

  const insertedOrUpdated = await knex("exchange_rates")
    .insert(dataToInsert)
    .onConflict(["base_currency_id", "target_currency_id", "rate_date"])
    .merge()
    .returning("*");

  return {
    message: "Currency rates have been successfully added",
    rates: insertedOrUpdated,
  };
};

const getRatesByBaseCurrency = async (baseCurrencyId) => {
  const result = await knex("exchange_rates")
    .select(
      "exchange_rates.rate_date",
      knex.raw(`
        json_agg(
          json_build_object(
            'id', exchange_rates.id,
            'rate', exchange_rates.rate,
            'target_currency_id', exchange_rates.target_currency_id,
            'target_code', target.code,
            'target_symbol', target.symbol
          )
          ORDER BY target.code
        ) as rates
      `),
    )
    .join(
      "currencies as target",
      "target.id",
      "exchange_rates.target_currency_id",
    )
    .where("exchange_rates.base_currency_id", baseCurrencyId)
    .groupBy("exchange_rates.rate_date")
    .orderBy("exchange_rates.rate_date", "desc");

  return result;
};

const deleteExchangeRatesByDate = async (baseCurrencyId, date) => {
  const deletedCount = await knex("exchange_rates")
    .where({ base_currency_id: baseCurrencyId, rate_date: date })
    .del();

  if (!deletedCount || deletedCount === 0) {
    throw ApiError.notFound("Exchange rates deletion error");
  }

  return deletedCount;
};

module.exports = {
  getAllUsers,
  createNews,
  deleteNewsById,
  updateNewsById,
  addRates,
  getRatesByBaseCurrency,
  deleteExchangeRatesByDate,
};
