import { useMemo, useState, useEffect } from "react";
import dayjs from "dayjs";
import { useGetMonthStatsQuery } from "../../redux/api/api";
import { useAuth } from "../../context/auth/useAuth";
import { currencyFormat } from "../../utils/format";
import Loader from "../Loader";
import Button from "../Button";
import ArrowIcon from "../Icons/ArrowIcon";
import toast from "react-hot-toast";

const FILL = { INCOME: "bg-lime-600", EXPENSE: "bg-sky-600" };

export default function TransactionsStats({ type }) {
  const { user } = useAuth();
  const currentMonth = useMemo(() => dayjs().format("YYYY-MM"), []);
  const [month, setMonth] = useState(currentMonth);
  const { data, currentData, isLoading, isFetching, isError, refetch } =
    useGetMonthStatsQuery({ type, month });

  useEffect(() => {
    if (isError && data && !currentData) {
      toast.error("Failed to update statistics. Showing previous data.");
    }
  }, [isError, data, currentData]);

  const shiftMonth = (delta) =>
    setMonth((m) => dayjs(`${m}-01`).add(delta, "month").format("YYYY-MM"));

  const categories = useMemo(() => {
    const rows = data?.categories ?? [];
    const sum = rows.reduce((s, c) => s + c.total, 0);
    return rows.map((c) => ({ ...c, share: sum ? (c.total / sum) * 100 : 0 }));
  }, [data]);

  const change =
    data?.previousTotal > 0
      ? ((data.total - data.previousTotal) / data.previousTotal) * 100
      : null;

  // opposing income and expenses
  const isGood =
    change === null ? null : type === "INCOME" ? change >= 0 : change <= 0;

  const topCategory = categories.find((c) => !c.isRest);

  if (isLoading) {
    return (
      <div className="flex min-h-77.5 items-center justify-center">
        <Loader className="w-6 h-6" />
      </div>
    );
  }

  if (isError && !data) {
    return (
      <div className="flex min-h-77.5 flex-col items-center justify-center gap-2">
        <p className="text-sm text-cyan-950">Failed to load stats</p>
        <Button variant="secondary" onClick={refetch}>
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <Button
          variant="icon"
          aria-label="Previous month"
          disabled={!data.hasOlder}
          onClick={() => shiftMonth(-1)}
        >
          <ArrowIcon className="text-emerald-800 rotate-180" />
        </Button>
        <h3 className="text-lg font-medium text-slate-900">
          {dayjs(`${month}-01`).format("MMMM YYYY")}
        </h3>
        <Button
          variant="icon"
          aria-label="Next month"
          disabled={month >= currentMonth}
          onClick={() => shiftMonth(1)}
        >
          <ArrowIcon className="text-emerald-800" />
        </Button>
      </div>

      <div
        className={
          isFetching ? "opacity-60 transition-opacity" : "transition-opacity"
        }
      >
        <div className="grid grid-cols-3 gap-3 mb-5">
          <Stat
            label="Total"
            value={currencyFormat(data.total, user.currency_code)}
          />

          <Stat
            label="vs previous month"
            value={
              change === null
                ? "—"
                : `${change > 0 ? "+" : ""}${change.toFixed(0)}%`
            }
            tone={
              isGood === null
                ? ""
                : isGood
                  ? "text-emerald-700"
                  : "text-rose-600"
            }
          />

          <Stat
            label="Top category"
            value={topCategory?.name ?? "—"}
            hint={topCategory ? `${topCategory.share.toFixed(0)}%` : undefined}
          />
        </div>

        <p className="text-xs text-cyan-900 mb-2">By category</p>
        {categories.length === 0 ? (
          <p className="text-xs text-gray-400">No transactions in this month</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {categories.map((c) => (
              <li key={c.id ?? "others"}>
                <div className="flex justify-between text-xs text-cyan-950 mb-1">
                  <span
                    className={
                      c.name === "Others" ? "text-gray-400" : undefined
                    }
                  >
                    {c.name}
                  </span>
                  <span
                    className={
                      c.name === "Others" ? "text-gray-400" : undefined
                    }
                  >
                    {currencyFormat(c.total, user.currency_code)} ·{" "}
                    {c.share.toFixed(0)}%
                  </span>
                </div>
                <div className="h-2 rounded-full bg-gray-100">
                  <div
                    className={`h-2 rounded-full ${FILL[type]}`}
                    style={{ width: `${c.share}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value, hint, tone = "" }) {
  return (
    <div className="flex flex-col items-center">
      <div>
        <p className="text-xs text-gray-400 truncate">{label}</p>
        <p className={`text-lg font-medium text-slate-900 truncate ${tone}`}>
          {value}
          {hint && <span className="text-xs text-gray-400 ml-1">{hint}</span>}
        </p>
      </div>
    </div>
  );
}
