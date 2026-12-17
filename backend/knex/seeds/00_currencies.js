/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.seed = async function (knex) {
  await knex("currencies").del();
  await knex("currencies").insert([
    {
      code: "USD",
      symbol: "$",
      name: "US Dollar",
      decimal_places: 2,
      is_active: true,
    },
    {
      code: "RUB",
      symbol: "₽",
      name: "Russian Ruble",
      decimal_places: 2,
      is_active: true,
    },
    {
      code: "EUR",
      symbol: "€",
      name: "Euro",
      decimal_places: 2,
      is_active: true,
    },
  ]);
};
