const express = require("express");
const {
  addTransaction,
  getTransactions,
  deleteTransaction,
  updateTransaction,
  monthStats,
  getDashboardData,
  getCategories,
} = require("../controllers/transactionController.js");

const router = express.Router();

router.post("/", addTransaction);
router.get("/", getTransactions);
router.delete("/:id", deleteTransaction);
router.patch("/:id", updateTransaction);
router.get("/stats/months", monthStats);
// TODO: dashboard route
router.get("/dashboard", getDashboardData);
router.get("/categories", getCategories);

module.exports = router;
