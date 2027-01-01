"use client";

import { useState, useRef, useEffect } from "react";
import { useParams } from "next/navigation";
import useSWR from "swr";
import {
  BarChart3,
  Calendar,
  CalendarDays,
  ChevronDown,
  Search,
  Star,
  Package,
  IndianRupee,
} from "lucide-react";

interface ItemRecordRow {
  name: string;
  quantitySold: number;
  revenue: number;
  ordersCount: number;
}

type DateFilterOption = "today" | "yesterday" | "7d" | "30d" | "month" | "overall" | "custom";

function getTodayDateString() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function getYesterdayDateString() {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  return `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, "0")}-${String(yesterday.getDate()).padStart(2, "0")}`;
}

function getCurrentMonthString() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export default function ItemRecordPage() {
  const params = useParams();
  const slug = (params?.menupages as string) || "";

  const [dateFilter, setDateFilter] = useState<DateFilterOption>("today");
  const [selectedDate, setSelectedDate] = useState(getTodayDateString());
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthString());
  const [showDropdown, setShowDropdown] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const getUrl = () => {
    if (!slug) return null;
    let url = `/api/orders/${slug}/item-record`;
    const today = new Date();

    if (dateFilter === "today") {
      url += `?date=${getTodayDateString()}`;
    } else if (dateFilter === "yesterday") {
      url += `?date=${getYesterdayDateString()}`;
    } else if (dateFilter === "7d") {
      const start = new Date(today);
      start.setDate(today.getDate() - 6);
      url += `?startDate=${start.toISOString().split("T")[0]}&endDate=${getTodayDateString()}`;
    } else if (dateFilter === "30d") {
      const start = new Date(today);
      start.setDate(today.getDate() - 29);
      url += `?startDate=${start.toISOString().split("T")[0]}&endDate=${getTodayDateString()}`;
    } else if (dateFilter === "month" && selectedMonth) {
      const [yStr, mStr] = selectedMonth.split("-");
      const lastDay = new Date(Number(yStr), Number(mStr), 0).getDate();
      url += `?startDate=${yStr}-${mStr}-01&endDate=${yStr}-${mStr}-${String(lastDay).padStart(2, "0")}`;
    } else if (dateFilter === "custom") {
      url += `?date=${selectedDate}`;
    }
    return url;
  };

  const { data, isLoading } = useSWR(
    getUrl(),
    (url: string) => fetch(url).then((r) => r.json()),
    { revalidateOnFocus: true }
  );

  const items: ItemRecordRow[] = data?.data?.items || [];
  const starredItem: ItemRecordRow | null = data?.data?.starredItem || null;
  const totalQuantity: number = data?.data?.totalQuantity || 0;
  const totalRevenue: number = data?.data?.totalRevenue || 0;

  const filteredItems = items.filter((item) => {
    if (!searchTerm.trim()) return true;
    return item.name.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const getDateFilterDisplay = () => {
    if (dateFilter === "today") return "Today";
    if (dateFilter === "yesterday") return "Yesterday";
    if (dateFilter === "7d") return "Last 7 Days";
    if (dateFilter === "30d") return "Last 30 Days";
    if (dateFilter === "month" && selectedMonth) {
      const [y, m] = selectedMonth.split("-");
      return new Date(Number(y), Number(m) - 1, 1).toLocaleDateString("en-US", {
        month: "short",
        year: "numeric",
      });
    }
    if (dateFilter === "overall") return "Overall";
    return new Date(selectedDate).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-xl sm:text-2xl font-bold text-text flex items-center gap-2">
          <BarChart3 className="w-6 h-6 text-primary" />
          Item Record
        </h1>
        <p className="text-xs sm:text-sm text-muted mt-0.5">
          Day-wise, month-wise &amp; overall item sales breakdown with most sold starred item.
        </p>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-wrap items-center gap-2 sm:gap-3 mb-6">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search item name..."
            className="w-full pl-9 pr-3 py-2 bg-[#FBF8F3] border border-border rounded-xl text-xs text-text focus:border-primary outline-none"
          />
        </div>

        <div className="relative">
          <Calendar className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="date"
            value={selectedDate}
            max={getTodayDateString()}
            onChange={(e) => {
              if (e.target.value) {
                setSelectedDate(e.target.value);
                setDateFilter("custom");
              }
            }}
            className="pl-8 pr-2 py-2 bg-[#FBF8F3] border border-border rounded-xl text-xs text-text focus:border-primary outline-none"
          />
        </div>

        <div>
          <input
            type="month"
            value={selectedMonth}
            max={getCurrentMonthString()}
            onChange={(e) => {
              if (e.target.value) {
                setSelectedMonth(e.target.value);
                setDateFilter("month");
              }
            }}
            aria-label="Filter by month"
            className={`px-3 py-2 bg-[#FBF8F3] border rounded-xl text-xs text-text focus:border-primary outline-none ${
              dateFilter === "month" ? "border-primary font-semibold" : "border-border"
            }`}
          />
        </div>

        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setShowDropdown(!showDropdown)}
            className="flex items-center gap-1.5 bg-primary/10 text-primary border border-primary/20 px-3 py-2 rounded-xl text-xs font-semibold hover:bg-primary/15 transition-all justify-between min-w-[130px]"
          >
            <span className="flex items-center gap-1.5">
              <CalendarDays className="w-3.5 h-3.5" />
              {getDateFilterDisplay()}
            </span>
            <ChevronDown size={12} strokeWidth={3} className={showDropdown ? "rotate-180 transition-transform" : "transition-transform"} />
          </button>

          {showDropdown && (
            <div className="absolute right-0 mt-2 w-44 bg-white border border-border rounded-xl shadow-lg z-50 overflow-hidden py-1">
              {[
                { value: "today", label: "Today" },
                { value: "yesterday", label: "Yesterday" },
                { value: "7d", label: "Last 7 Days" },
                { value: "30d", label: "Last 30 Days" },
                { value: "month", label: "This Month" },
                { value: "overall", label: "Overall" },
              ].map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => {
                    setDateFilter(opt.value as DateFilterOption);
                    setShowDropdown(false);
                  }}
                  className={`w-full text-left px-3 py-2 text-xs hover:bg-surface transition-colors ${
                    dateFilter === opt.value ? "bg-primary/10 text-primary font-semibold" : "text-text"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mb-6">
        <div className="bg-white border border-amber-300/80 rounded-2xl p-4 sm:p-5 shadow-xs flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-700 flex items-center gap-1">
              <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
              Starred / Most Sold
            </span>
            <p className="text-lg font-extrabold text-text tracking-tight truncate mt-1">
              {starredItem ? starredItem.name : "—"}
            </p>
            <p className="text-[11px] text-muted mt-0.5">
              {starredItem ? `${starredItem.quantitySold} sold • ₹${starredItem.revenue.toLocaleString("en-IN")}` : "No sales"}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-100 border border-amber-200 flex items-center justify-center text-amber-700 flex-shrink-0">
            <Star className="w-5 h-5 fill-amber-500 text-amber-500" />
          </div>
        </div>

        <div className="bg-white border border-border/80 rounded-2xl p-4 sm:p-5 shadow-xs flex items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">Total Items Sold</span>
            <p className="text-2xl font-extrabold text-text tracking-tight mt-1">{totalQuantity}</p>
            <p className="text-[11px] text-muted mt-0.5">{getDateFilterDisplay()}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary flex-shrink-0">
            <Package className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-border/80 rounded-2xl p-4 sm:p-5 shadow-xs flex items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">Total Item Revenue</span>
            <p className="text-2xl font-extrabold text-text tracking-tight mt-1">
              ₹{totalRevenue.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
            </p>
            <p className="text-[11px] text-muted mt-0.5">across {items.length} unique items</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary flex-shrink-0">
            <IndianRupee className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Item Record Table */}
      <div className="bg-white border border-border rounded-2xl overflow-hidden shadow-sm">
        {isLoading ? (
          <div className="p-8 text-center text-xs text-muted">Loading item records...</div>
        ) : filteredItems.length === 0 ? (
          <div className="p-10 text-center">
            <BarChart3 className="w-10 h-10 text-muted/40 mx-auto mb-2" />
            <p className="text-sm font-semibold text-text">No item sales found</p>
            <p className="text-xs text-muted mt-1">Try selecting a different date or month filter.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FBF8F3] border-b border-border text-[11px] font-bold uppercase tracking-wider text-muted">
                  <th className="py-3 px-4">#</th>
                  <th className="py-3 px-4">Item Name</th>
                  <th className="py-3 px-4 text-right">Quantity Sold</th>
                  <th className="py-3 px-4 text-right">Total Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-xs sm:text-sm">
                {filteredItems.map((item, idx) => {
                  const isTop = starredItem && item.name === starredItem.name;
                  return (
                    <tr key={item.name} className={isTop ? "bg-amber-50/40" : "hover:bg-stone-50/70"}>
                      <td className="py-3 px-4 font-bold text-muted">{idx + 1}</td>
                      <td className="py-3 px-4 font-bold text-text">
                        <div className="flex items-center gap-2">
                          <span>{item.name}</span>
                          {isTop && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300">
                              <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                              Most Sold
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-extrabold text-text">{item.quantitySold}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-text">
                        ₹{Number(item.revenue).toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
