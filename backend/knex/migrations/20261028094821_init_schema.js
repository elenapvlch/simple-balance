/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = async function (knex) {
  await knex.schema.createTable("currencies", (table) => {
    table.increments("id");
    table.string("code", 10).notNullable().unique();
    table.string("symbol", 8).notNullable();
    table.string("name", 100).notNullable();
    table.smallint("decimal_places").notNullable().defaultTo(2);
    table.boolean("is_active").notNullable().defaultTo(true);
    table.timestamps(true, true);
  });

  await knex.raw(`
    ALTER TABLE currencies
      ADD CONSTRAINT currencies_code_format
        CHECK (code ~ '^[A-Z]{3,10}$'),
      ADD CONSTRAINT currencies_decimal_places_range
        CHECK (decimal_places BETWEEN 0 AND 18)
  `);

  await knex.schema.createTable("users", (table) => {
    table.increments("id");
    table.string("email", 255).notNullable();
    table.string("password_hash").notNullable();
    table.string("user_name", 100).notNullable();
    table.text("profile_image_url");
    table
      .enu("user_role", ["ADMIN", "MEMBER"])
      .notNullable()
      .defaultTo("MEMBER");
    table
      .integer("base_currency_id")
      .notNullable()
      .references("id")
      .inTable("currencies")
      .onDelete("RESTRICT")
      .index();
    table.timestamps(true, true);
  });

  await knex.raw(
    `CREATE UNIQUE INDEX users_email_lower_unique ON users (lower(email))`,
  );

  await knex.schema.createTable("categories", (table) => {
    table.increments("id");
    table.string("name", 100).notNullable();
    table.enu("type", ["INCOME", "EXPENSE"]).notNullable();
    table
      .integer("user_id")
      .nullable()
      .references("id")
      .inTable("users")
      .onDelete("CASCADE");
    table.boolean("is_active").notNullable().defaultTo(true);
    table.timestamps(true, true);
    table.unique(["id", "type"]); // transactions FK (category_id, type)
  });

  await knex.raw(`
    CREATE UNIQUE INDEX categories_unique_system
    ON categories (lower(name), type)
    WHERE user_id IS NULL
  `);

  await knex.raw(`
    CREATE UNIQUE INDEX categories_unique_user
    ON categories (user_id, type, lower(name))
    WHERE user_id IS NOT NULL
  `);

  await knex.schema.createTable("transactions", (table) => {
    table.increments("id");
    table
      .integer("user_id")
      .notNullable()
      .references("id")
      .inTable("users")
      .onDelete("CASCADE");
    table.enu("type", ["INCOME", "EXPENSE"]).notNullable();
    table.decimal("amount", 20, 8).notNullable();
    table
      .integer("currency_id")
      .notNullable()
      .references("id")
      .inTable("currencies")
      .onDelete("RESTRICT")
      .index();
    table.integer("category_id").notNullable();
    table.date("transaction_date").notNullable();
    table.string("title", 200).notNullable();
    table.text("note");
    table.timestamps(true, true);
    table
      .foreign(["category_id", "type"])
      .references(["id", "type"])
      .inTable("categories");
    table.index(["user_id", "category_id"]);
  });

  await knex.raw(`
    CREATE INDEX transactions_user_date_idx
      ON transactions (user_id, transaction_date DESC, id DESC)
`);

  await knex.raw(`
    ALTER TABLE transactions
      ADD CONSTRAINT transactions_amount_positive CHECK (amount > 0)
  `);

  await knex.schema.createTable("news", (table) => {
    table.increments("id");
    table.string("title", 255).notNullable();
    table.text("content").notNullable();
    table
      .integer("author_id")
      .notNullable()
      .references("id")
      .inTable("users")
      .onDelete("RESTRICT")
      .index();
    table.timestamps(true, true);
  });

  await knex.raw(`CREATE INDEX news_created_at_idx ON news (created_at DESC)`);

  await knex.schema.createTable("exchange_rates", (table) => {
    table.increments("id");
    table
      .integer("base_currency_id")
      .notNullable()
      .references("id")
      .inTable("currencies")
      .onDelete("CASCADE");
    table
      .integer("target_currency_id")
      .notNullable()
      .references("id")
      .inTable("currencies")
      .onDelete("CASCADE")
      .index();
    table.decimal("rate", 24, 12).notNullable();
    table.date("rate_date").notNullable();
    table.string("source", 50);
    table
      .integer("updated_by")
      .nullable()
      .references("id")
      .inTable("users")
      .onDelete("SET NULL");
    table.timestamps(true, true);
    table.unique(["base_currency_id", "target_currency_id", "rate_date"]);
  });

  await knex.raw(`
    ALTER TABLE exchange_rates
      ADD CONSTRAINT exchange_rates_different_currencies
        CHECK (base_currency_id <> target_currency_id),
      ADD CONSTRAINT exchange_rates_rate_positive
        CHECK (rate > 0)
  `);
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = async function (knex) {
  await knex.schema.dropTableIfExists("exchange_rates");
  await knex.schema.dropTableIfExists("news");
  await knex.schema.dropTableIfExists("transactions");
  await knex.schema.dropTableIfExists("categories");
  await knex.schema.dropTableIfExists("users");
  await knex.schema.dropTableIfExists("currencies");
};
