"use client";

import { useState, useRef, useEffect } from "react";
import { useParams } from "next/navigation";
import useSWR from "swr";
import {
  Boxes,
  Plus,
  Trash2,
  Calendar,
  CalendarDays,
  ChevronDown,
  Search,
  IndianRupee,
  Package,
  Tag,
  X,
  Pencil,
} from "lucide-react";

interface InventoryEntry {
  _id: string;
  itemName: string;
  quantity: string;
  category: string;
  price: number;
  purchaseDate: string;
  notes?: string;
}

type DateFilterOption = "today" | "yesterday" | "7d" | "30d" | "month" | "overall" | "custom";

const CATEGORIES = ["Dairy", "Vegetables", "Groceries", "Beverages", "Packaging", "Other"] as const;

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

export default function InventoryPage() {
  const params = useParams();
  const slug = (params?.menupages as string) || "";

  const [dateFilter, setDateFilter] = useState<DateFilterOption>("today");
  const [selectedDate, setSelectedDate] = useState(getTodayDateString());
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthString());
  const [showDropdown, setShowDropdown] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Add/Edit item modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [itemName, setItemName] = useState("");
  const [quantity, setQuantity] = useState("");
  const [category, setCategory] = useState<string>("Dairy");
  const [price, setPrice] = useState("");
  const [purchaseDate, setPurchaseDate] = useState(getTodayDateString());
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const getInventoryUrl = () => {
    if (!slug) return null;
    let url = `/api/inventory/${slug}`;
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
    // overall => no date query params
    return url;
  };

  const { data, isLoading, mutate } = useSWR(
    getInventoryUrl(),
    (url: string) => fetch(url).then((r) => r.json()),
    { revalidateOnFocus: true }
  );

  const items: InventoryEntry[] = data?.data || [];

  const filteredItems = items.filter((item) => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      item.itemName.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.quantity.toLowerCase().includes(q)
    );
  });

  const totalSpend = filteredItems.reduce((sum, item) => sum + (Number(item.price) || 0), 0);

  // Top category calculation
  const categoryTotals: Record<string, number> = {};
  for (const item of filteredItems) {
    categoryTotals[item.category] = (categoryTotals[item.category] || 0) + (Number(item.price) || 0);
  }
  const topCategory = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1])[0];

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

  const openAddModal = () => {
    setEditingId(null);
    setItemName("");
    setQuantity("");
    setCategory("Dairy");
    setPrice("");
    setPurchaseDate(dateFilter === "custom" ? selectedDate : getTodayDateString());
    setNotes("");
    setErrorMsg("");
    setShowAddModal(true);
  };

  const openEditModal = (item: InventoryEntry) => {
    setEditingId(item._id);
    setItemName(item.itemName);
    setQuantity(item.quantity);
    setCategory(item.category || "Other");
    setPrice(String(item.price));
    setPurchaseDate(new Date(item.purchaseDate).toISOString().split("T")[0]);
    setNotes(item.notes || "");
    setErrorMsg("");
    setShowAddModal(true);
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    if (!itemName.trim() || !quantity.trim() || price === "") {
      setErrorMsg("Please enter item name, quantity, and price.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/inventory/${slug}`, {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(editingId ? { id: editingId } : {}),
          itemName: itemName.trim(),
          quantity: quantity.trim(),
          category,
          price: Number(price),
          purchaseDate,
          notes: notes.trim(),
        }),
      });
      const json = await res.json();
      if (!json.success) {
        setErrorMsg(json.message || "Failed to save item.");
      } else {
        setEditingId(null);
        setItemName("");
        setQuantity("");
        setPrice("");
        setNotes("");
        setShowAddModal(false);
        mutate();
      }
    } catch {
      setErrorMsg("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/inventory/${slug}?id=${deleteTarget.id}`, { method: "DELETE" });
      const json = await res.json();
      if (json.success) {
        setDeleteTarget(null);
        mutate();
      }
    } catch {} finally {
      setDeleting(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-text flex items-center gap-2">
            <Boxes className="w-6 h-6 text-primary" />
            Inventory &amp; Stock Expenses
          </h1>
          <p className="text-xs sm:text-sm text-muted mt-0.5">
            Track daily stock purchases (milk, veggies, groceries) — completely separate from order revenue.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl menu-primary-btn text-white text-xs sm:text-sm font-bold shadow-sm hover:brightness-110 transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Stock Entry
        </button>
      </div>

      {/* Filters Bar (same as Payment Completed) */}
      <div className="flex flex-wrap items-center gap-2 sm:gap-3 mb-6">
        {/* Search */}
        <div className="relative flex-1 min-w-[180px]">
          <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search item, category..."
            className="w-full pl-9 pr-3 py-2 bg-[#FBF8F3] border border-border rounded-xl text-xs text-text focus:border-primary outline-none"
          />
        </div>

        {/* Date Picker */}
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

        {/* Month Picker */}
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

        {/* Dropdown */}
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
        <div className="bg-white border border-border/80 rounded-2xl p-4 sm:p-5 shadow-xs flex items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">Total Stock Expense</span>
            <p className="text-2xl font-extrabold text-text tracking-tight mt-1">
              ₹{totalSpend.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
            </p>
            <p className="text-[11px] text-muted mt-0.5">{getDateFilterDisplay()}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary flex-shrink-0">
            <IndianRupee className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-border/80 rounded-2xl p-4 sm:p-5 shadow-xs flex items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">Total Entries</span>
            <p className="text-2xl font-extrabold text-text tracking-tight mt-1">{filteredItems.length}</p>
            <p className="text-[11px] text-muted mt-0.5">purchases logged</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary flex-shrink-0">
            <Package className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-border/80 rounded-2xl p-4 sm:p-5 shadow-xs flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">Top Category</span>
            <p className="text-xl font-extrabold text-text tracking-tight truncate mt-1">
              {topCategory ? topCategory[0] : "—"}
            </p>
            <p className="text-[11px] text-muted mt-0.5">
              {topCategory ? `₹${topCategory[1].toLocaleString("en-IN", { maximumFractionDigits: 2 })} spent` : "No entries yet"}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary flex-shrink-0">
            <Tag className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Entries Cards Grid */}
      {isLoading ? (
        <div className="bg-[#FBF8F3] border border-border rounded-2xl p-8 text-center text-xs text-muted">
          Loading inventory entries...
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="bg-[#FBF8F3] border border-border rounded-2xl p-10 text-center shadow-sm">
          <Boxes className="w-10 h-10 text-muted/40 mx-auto mb-2" />
          <p className="text-sm font-semibold text-text">No stock entries found</p>
          <p className="text-xs text-muted mt-1">
            Click &quot;Add Stock Entry&quot; to log milk, veggies, or other purchases.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {filteredItems.map((item) => (
            <div
              key={item._id}
              className="bg-[#FBF8F3] border border-border rounded-2xl p-4 shadow-sm hover:border-primary/50 transition-all flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-stone-200/70 text-stone-700">
                    {item.category}
                  </span>
                  <span className="text-[11px] text-muted">
                    {new Date(item.purchaseDate).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                </div>

                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-bold text-text leading-snug">{item.itemName}</h3>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary flex-shrink-0">
                    {item.quantity}
                  </span>
                </div>

                {item.notes && (
                  <p className="text-[11px] text-muted mt-1.5 line-clamp-2">{item.notes}</p>
                )}
              </div>

              <div className="pt-3 border-t border-border/70 flex items-center justify-between">
                <span className="text-base font-extrabold text-text font-mono">
                  ₹{Number(item.price).toFixed(2)}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => openEditModal(item)}
                    title="Edit entry"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-border text-xs font-semibold text-stone-700 hover:border-primary hover:text-primary transition-colors cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Edit
                  </button>
                  <button
                    onClick={() => setDeleteTarget({ id: item._id, name: item.itemName })}
                    title="Delete entry"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-border text-xs font-semibold text-rose-600 hover:bg-rose-50 hover:border-rose-200 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Stock Entry Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-border rounded-2xl w-full max-w-md p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-stone-900">
                {editingId ? "Edit Stock Entry" : "Add Stock Entry"}
              </h2>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1 rounded-lg text-stone-400 hover:text-stone-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveItem} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-stone-700 block mb-1">Item Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 1L Milk Packets, Tomatoes, Coffee Beans"
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  className="w-full px-3 py-2 border border-stone-200 rounded-xl text-xs focus:border-primary outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-stone-700 block mb-1">Quantity *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 7 packets, 2 kg"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="w-full px-3 py-2 border border-stone-200 rounded-xl text-xs focus:border-primary outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-stone-700 block mb-1">Total Price (₹) *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    placeholder="e.g. 205"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full px-3 py-2 border border-stone-200 rounded-xl text-xs focus:border-primary outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-stone-700 block mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 border border-stone-200 rounded-xl text-xs focus:border-primary outline-none bg-white"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-stone-700 block mb-1">Purchase Date</label>
                  <input
                    type="date"
                    value={purchaseDate}
                    max={getTodayDateString()}
                    onChange={(e) => setPurchaseDate(e.target.value)}
                    className="w-full px-3 py-2 border border-stone-200 rounded-xl text-xs focus:border-primary outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-stone-700 block mb-1">Notes (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Amul Gold from local dairy"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 border border-stone-200 rounded-xl text-xs focus:border-primary outline-none"
                />
              </div>

              {errorMsg && (
                <p className="text-xs text-rose-600 font-medium">{errorMsg}</p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-stone-600 hover:bg-stone-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl menu-primary-btn text-white text-xs font-bold hover:brightness-110 disabled:opacity-50"
                >
                  {submitting ? "Saving..." : "Save Entry"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Custom Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-border rounded-2xl w-full max-w-sm p-5 shadow-xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600 flex-shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-stone-900">Delete Stock Entry</h3>
                <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                  Are you sure you want to delete <strong className="text-stone-900">{deleteTarget.name}</strong>? This action cannot be undone.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-stone-600 hover:bg-stone-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteConfirm}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold disabled:opacity-50"
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
