"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { motion } from "framer-motion";
import { Package, Clock, Armchair, Check, X, Wallet, Smartphone, Loader2, ChevronDown, MessageSquare, Pencil, Plus, Minus, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import useSWR, { mutate } from "swr";
import { getPusherClient } from "@/lib/pusher-client";

// ─── Types ───
type OrderItem = {
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  selectedModifiers?: Array<{ groupName: string; name: string; price: number }>;
};

type PaymentMethod = "cash" | "upi";
type OrderStatus = "pending" | "preparing" | "ready" | "served" | "cancelled";
type PaymentStatus = "pending" | "completed" | "failed";

type Order = {
  _id: string;
  orderNumber: number;
  createdAt: string;
  tableNumber: string;
  total: number;
  discount?: number;
  discountCode?: string;
  items: OrderItem[];
  paymentMethod: PaymentMethod;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  upiId?: string;
  specialInstructions?: string;
  notes?: string;
  parentOrderNumber?: number;
  isAddonRound?: boolean;
};

// New Orders Skeleton Loader
const NewOrdersSkeleton = () => {
  return (
    <div className="bg-white rounded-2xl border border-border p-4 sm:p-6 w-full min-h-[600px] shadow-sm overflow-x-hidden">
      <div className="flex items-center justify-between mb-6">
        <div className="h-6 w-32 bg-surface rounded animate-pulse"></div>
        <div className="h-6 w-16 bg-surface rounded-full animate-pulse"></div>
      </div>
      <div className="space-y-4">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="bg-[#FBF8F3] rounded-2xl p-4 sm:p-5 border border-border">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4 mb-4 sm:mb-5">
              <div className="flex items-start sm:items-center gap-3 sm:gap-4">
                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-surface animate-pulse"></div>
                <div className="space-y-2">
                  <div className="h-4 w-40 bg-surface rounded animate-pulse"></div>
                  <div className="h-3 w-32 bg-surface rounded animate-pulse"></div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="h-6 w-16 bg-surface rounded animate-pulse"></div>
                <div className="h-8 w-20 bg-surface rounded-md animate-pulse"></div>
                <div className="h-8 w-20 bg-surface rounded-md animate-pulse"></div>
              </div>
            </div>
            <div className="space-y-2">
              <div className="h-12 bg-surface rounded-xl animate-pulse"></div>
              <div className="h-12 bg-surface rounded-xl animate-pulse"></div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default function NewOrdersPage() {
  const params = useParams();
  const slug = params?.menupages as string;
  const { toast } = useToast();
  const [editingOrder, setEditingOrder] = useState<any | null>(null);
  const [editItems, setEditItems] = useState<OrderItem[]>([]);
  const [savingEdit, setSavingEdit] = useState(false);
  const [selectedAddItemId, setSelectedAddItemId] = useState<string>("");

  const { data: menuData } = useSWR(
    editingOrder && slug ? `/api/menu/${slug}` : null,
    (u: string) => fetch(u).then((r) => r.json())
  );
  const menuList: Array<{ _id: string; name: string; price: number }> = menuData?.data || [];

  const openEditOrder = (order: any) => {
    setEditingOrder(order);
    setEditItems(order.items.map((it: any) => ({ ...it })));
    setSelectedAddItemId("");
  };

  const handleSaveEditOrder = async () => {
    if (!editingOrder || editItems.length === 0) return;
    setSavingEdit(true);
    try {
      const res = await fetch(`/api/orders/${slug}?id=${editingOrder._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: editItems }),
      });
      const json = await res.json();
      if (json.success) {
        toast({ title: "Order Updated", description: `Order #${editingOrder.orderNumber} updated.` });
        setEditingOrder(null);
        mutate(`/api/orders/${slug}?orderStatus=pending`);
      } else {
        toast({ title: "Update Failed", description: json.message || "Could not update order.", variant: "destructive" });
      }
    } catch {
      toast({ title: "Network Error", description: "Please try again.", variant: "destructive" });
    } finally {
      setSavingEdit(false);
    }
  };

  const [updating, setUpdating] = useState<string | null>(null);
  const [expandedOrders, setExpandedOrders] = useState<Record<string, boolean>>({});
  // Track accepted/handled order IDs locally to permanently exclude them from rendering
  const [handledOrderIds, setHandledOrderIds] = useState<Set<string>>(new Set());

  const ordersUrl = slug ? `/api/orders/${slug}?status=pending` : null;
  const { data, isLoading: swrLoading, mutate: boundMutate } = useSWR(ordersUrl, {
    refreshInterval: 4000,
    revalidateOnFocus: true,
  });

  const rawOrders = data?.success && Array.isArray(data.data) ? (data.data as Order[]) : [];
  // Genuinely filter out any order that has been handled locally
  const orders = rawOrders.filter(o => !handledOrderIds.has(o._id) && o.orderStatus === 'pending');
  const loading = swrLoading;

  // Real-time listener via Pusher for immediate instant order arrivals & updates
  useEffect(() => {
    if (!slug) return;
    const pusher = getPusherClient();
    if (!pusher) return;

    const channelName = `cafe-${slug.toLowerCase()}`;
    const channel = pusher.subscribe(channelName);

    const handleOrderEvent = (payload?: any) => {
      // If an order status was updated away from pending, ensure it is added to handledOrderIds
      if (payload?.orderId && payload?.orderStatus && payload.orderStatus !== 'pending') {
        setHandledOrderIds(prev => new Set(prev).add(payload.orderId));
      }
      boundMutate();
      window.dispatchEvent(new Event('refresh-admin-stats'));
    };

    channel.bind('new-order', handleOrderEvent);
    channel.bind('order-status-updated', handleOrderEvent);

    return () => {
      channel.unbind('new-order', handleOrderEvent);
      channel.unbind('order-status-updated', handleOrderEvent);
      pusher.unsubscribe(channelName);
    };
  }, [slug, boundMutate]);

  const handleUpdateStatus = async (orderId: string, newStatus: OrderStatus, paymentStatus?: PaymentStatus) => {
    setUpdating(orderId);
    // 🛡️ Permanently mark this order as handled immediately so it can NEVER flash or come back
    setHandledOrderIds(prev => new Set(prev).add(orderId));

    const targetOrder = orders.find(o => o._id === orderId);

    // ⚡ Optimistic UI update: Remove the order from view instantly (0ms latency feel)
    const previousData = data;
    if (data?.success && Array.isArray(data.data)) {
      const remainingOrders = data.data.filter((o: Order) => o._id !== orderId && !handledOrderIds.has(o._id));
      const remainingCount = remainingOrders.length;
      boundMutate(
        {
          ...data,
          data: remainingOrders,
        },
        false // Do not revalidate immediately
      );
      // Immediately notify layout to decrement sidebar badge to match remaining count
      window.dispatchEvent(new CustomEvent('refresh-admin-stats', { detail: { pendingCount: remainingCount } }));
    }

    try {
      const updatePayload: any = { orderStatus: newStatus };
      if (paymentStatus) updatePayload.paymentStatus = paymentStatus;

      const res = await fetch(`/api/orders/${slug}?id=${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatePayload),
      });
      const resData = await res.json();
      if (resData.success) {
        const orderNum = targetOrder?.orderNumber ?? resData.data?.orderNumber;
        const tableNum = targetOrder?.tableNumber ?? resData.data?.tableNumber;
        toast({
          title: newStatus === 'preparing' 
            ? (paymentStatus === 'completed' ? 'Payment Confirmed & Accepted' : 'Order Accepted')
            : 'Order Rejected',
          description: newStatus === 'preparing' 
            ? (paymentStatus === 'completed'
                ? `Order #${orderNum} payment confirmed and moved to kitchen.`
                : `Order #${orderNum} has been accepted and moved to preparing.`)
            : `Order #${orderNum} has been rejected. Notification sent to Table ${tableNum}.`,
          variant: newStatus === 'cancelled' ? 'destructive' : 'default',
        });
        
        // Ensure the accepted order is permanently excluded from SWR cache
        boundMutate(
          (current: any) => {
            if (!current?.data || !Array.isArray(current.data)) return current;
            return {
              ...current,
              data: current.data.filter((o: Order) => o._id !== orderId && o.orderStatus === 'pending'),
            };
          },
          true // Revalidate in background to get clean fresh list
        );
        window.dispatchEvent(new Event('refresh-admin-stats'));
      } else {
        // Rollback optimistic update on failure
        if (previousData) {
          boundMutate(previousData, false);
          window.dispatchEvent(new CustomEvent('refresh-admin-stats', { detail: { pendingCount: previousData.data?.length || 1 } }));
        }
        throw new Error(resData.message || "Failed to update order");
      }
    } catch (err: any) {
      if (previousData) boundMutate(previousData, false);
      toast({
        title: "Error",
        description: err.message || "Something went wrong",
        variant: "destructive",
      });
    } finally {
      setUpdating(null);
    }
  };

  // Helper to format time
  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins} mins ago`;
    const hours = Math.floor(diffMins / 60);
    if (hours < 24) return `${hours} hours ago`;
    return date.toLocaleDateString();
  };

  // Helper to get payment method badge styles
  const getPaymentBadge = (method: PaymentMethod) => {
    if (method === "upi") {
      return {
        icon: Smartphone,
        bgColor: "bg-emerald-50",
        textColor: "text-emerald-700",
        borderColor: "border-emerald-200",
        label: "UPI"
      };
    } else {
      return {
        icon: Wallet,
        bgColor: "bg-amber-50",
        textColor: "text-amber-700",
        borderColor: "border-amber-200",
        label: "Cash"
      };
    }
  };

  if (loading && orders.length === 0) {
    return <NewOrdersSkeleton />;
  }

  return (
    <div className="bg-white rounded-2xl border border-border p-4 sm:p-6 w-full min-h-[600px] shadow-sm overflow-x-hidden">
      {/* ─── Page Title ─── */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-primary/10 rounded-xl flex items-center justify-center border border-primary/20">
            <Package className="w-4 h-4 text-primary" />
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-text tracking-tight">
            New Orders
          </h2>
          {loading && <Loader2 size={16} className="animate-spin text-muted/60" />}
        </div>
        <span className="text-xs sm:text-sm bg-primary/10 text-primary border border-primary/20 px-3 py-1.5 rounded-lg font-semibold">
          {orders.length} New
        </span>
      </div>

      {/* ─── Orders List ─── */}
      <div className="flex flex-col gap-4 sm:gap-6">
        {orders.length === 0 && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center py-20"
          >
            <div className="w-20 h-20 bg-surface rounded-2xl flex items-center justify-center border border-border mb-4">
              <Package size={40} className="text-muted/40" />
            </div>
            <p className="text-sm font-medium text-text">No new orders at the moment</p>
            <p className="text-xs text-muted mt-1">New orders will appear here automatically</p>
          </motion.div>
        )}

        {orders.map((order, index) => {
          const paymentBadge = getPaymentBadge(order.paymentMethod);
          const PaymentIcon = paymentBadge.icon;
          const isUpdating = updating === order._id;
          
          const isExpanded = !!expandedOrders[order._id];
          const showExpandButton = order.items.length > 3;
          const visibleItems = showExpandButton && !isExpanded ? order.items.slice(0, 2) : order.items;
          const remainingCount = order.items.length - 2;

          return (
            <motion.div
              key={order._id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: index * 0.05 }}
              className={`bg-[#FBF8F3] border border-border rounded-2xl p-4 sm:p-5 hover:border-primary transition-all duration-300 shadow-sm ${isUpdating ? 'opacity-60 pointer-events-none' : ''}`}
            >
              {/* ─── Order Header ─── */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4 mb-4 sm:mb-5">
                
                {/* Left: Icon & Meta */}
                <div className="flex items-start sm:items-center gap-3 sm:gap-4">
                  {/* Icon Circle */}
                  <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0 border border-primary/20">
                    <Package size={18} className="text-primary" strokeWidth={2} />
                  </div>
                  
                  {/* Text Info */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center flex-wrap gap-1.5 sm:gap-2">
                      <h3 className="text-text font-bold text-sm sm:text-lg tracking-tight">
                        Order #{order.orderNumber}
                      </h3>
                      
                      {/* Payment Method Badge */}
                      <div className={`flex items-center gap-1 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-lg ${paymentBadge.bgColor} ${paymentBadge.textColor} border ${paymentBadge.borderColor} text-[10px] sm:text-xs font-bold whitespace-nowrap`}>
                        <PaymentIcon size={10} strokeWidth={2.5} />
                        <span>{paymentBadge.label}</span>
                      </div>

                      {/* Payment Status Badge */}
                      {order.paymentStatus !== 'completed' ? (
                        <div className="flex items-center gap-1 px-2 py-0.5 sm:px-2 sm:py-1 rounded-lg bg-amber-100 text-amber-900 border border-amber-300 text-[10px] sm:text-xs font-bold whitespace-nowrap">
                          <Clock size={10} strokeWidth={2.5} />
                          <span>Collect at Counter</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1 px-2 py-0.5 sm:px-2 sm:py-1 rounded-lg bg-emerald-100 text-emerald-800 border border-emerald-300 text-[10px] sm:text-xs font-bold whitespace-nowrap">
                          <Check size={10} strokeWidth={2.5} />
                          <span>Paid</span>
                        </div>
                      )}
                    </div>
                    
                    <div className="flex items-center gap-2 text-[10px] sm:text-sm text-muted font-medium mt-0.5 sm:mt-1">
                      <div className="flex items-center gap-1">
                        <Clock size={12} />
                        <span>{formatTime(order.createdAt)}</span>
                      </div>
                      <span className="text-border">•</span>
                      <div className="flex items-center gap-1">
                        <Armchair size={12} />
                        <span>Table {order.tableNumber}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right: Actions */}
                <div className="flex items-center justify-between lg:justify-end gap-3 w-full lg:w-auto mt-2 lg:mt-0 border-t lg:border-t-0 border-border pt-3 lg:pt-0">
                  <div className="flex flex-col items-start lg:items-end">
                    <span className="text-lg sm:text-xl font-extrabold text-text tracking-tight">
                      ₹{order.total.toFixed(2)}
                    </span>
                    {order.discount && order.discount > 0 ? (
                      <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 border border-emerald-200/60 px-1.5 py-0.5 rounded-md mt-0.5">
                        🏷️ {order.discountCode || 'Promo'} (-₹{order.discount})
                      </span>
                    ) : null}
                  </div>
                  
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    {/* Confirm Paid & Accept Button (Primary) */}
                    <button
                      onClick={() => handleUpdateStatus(order._id, "preparing", "completed")}
                      disabled={isUpdating}
                      className="flex items-center gap-1 sm:gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-[10px] sm:text-xs font-bold transition-all duration-300 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed active:scale-95"
                      title="Customer paid at counter: confirm payment and start preparing food"
                    >
                      <Check size={12} strokeWidth={3} />
                      <span>Confirm Paid & Accept</span>
                    </button>

                    {/* Accept (Pay Later) Button */}
                    <button
                      onClick={() => handleUpdateStatus(order._id, "preparing")}
                      disabled={isUpdating}
                      className="flex items-center gap-0.5 sm:gap-1 bg-white border border-border text-text hover:bg-surface px-2 py-1.5 sm:px-2.5 sm:py-2 rounded-xl text-[10px] sm:text-xs font-semibold transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed shadow-2xs"
                      title="Accept order now without confirming payment"
                    >
                      <span>Pay Later</span>
                    </button>

                    {/* Edit Order Button */}
                    <button
                      onClick={() => openEditOrder(order)}
                      disabled={isUpdating}
                      className="flex items-center gap-0.5 sm:gap-1 bg-white border border-border text-stone-700 hover:border-primary hover:text-primary px-2 py-1.5 sm:px-2.5 sm:py-2 rounded-xl text-[10px] sm:text-xs font-bold transition-all duration-300 disabled:opacity-50 shadow-2xs"
                      title="Edit order items"
                    >
                      <Pencil size={12} />
                      <span className="hidden sm:inline">Edit</span>
                    </button>

                    {/* Reject Button */}
                    <button
                      onClick={() => handleUpdateStatus(order._id, "cancelled")}
                      disabled={isUpdating}
                      className="flex items-center gap-0.5 sm:gap-1 bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 hover:border-rose-300 px-2 py-1.5 sm:px-2.5 sm:py-2 rounded-xl text-[10px] sm:text-xs font-bold transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed shadow-2xs"
                      title="Reject order"
                    >
                      <X size={12} strokeWidth={3} />
                      <span className="hidden sm:inline">Reject</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* ─── Order Items ─── */}
              <div className="space-y-1.5 sm:space-y-2">
                {visibleItems.map((item, itemIndex) => (
                  <div
                    key={`${order._id}-${item.menuItemId}-${itemIndex}`}
                    className="bg-white rounded-xl px-3 sm:px-4 py-2 sm:py-3 flex items-center justify-between border border-border hover:border-primary/50 transition-all duration-300 shadow-sm"
                  >
                    <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                      {/* Quantity Badge */}
                      <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-lg bg-primary/10 text-primary text-[10px] sm:text-xs font-bold flex items-center justify-center flex-shrink-0 border border-primary/20">
                        {item.quantity}
                      </span>
                      <div className="min-w-0 flex-1">
                        <span className="text-xs sm:text-sm font-semibold text-text truncate block">
                          {item.name}
                        </span>
                        {item.selectedModifiers && item.selectedModifiers.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-0.5">
                            {item.selectedModifiers.map((mod, modIdx) => (
                              <span
                                key={modIdx}
                                className="inline-flex items-center px-1.5 py-0.2 text-[10px] font-medium bg-[#B8860B]/10 text-[#9C7006] rounded border border-[#B8860B]/20"
                              >
                                +{mod.name} {mod.price > 0 ? `(₹${mod.price})` : ''}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                    <span className="text-xs sm:text-sm font-bold text-muted whitespace-nowrap ml-2">
                      ₹{(item.price * item.quantity).toFixed(2)}
                    </span>
                  </div>
                ))}
                
                {showExpandButton && !isExpanded && remainingCount > 0 && (
                  <div className="text-[10px] sm:text-xs text-muted italic px-1">
                    +{remainingCount} more item{remainingCount > 1 ? 's' : ''}
                  </div>
                )}
              </div>

              {/* ─── Customer Special Request / Kitchen Note ─── */}
              {Boolean(order.specialInstructions?.trim() || order.notes?.trim()) && (
                <div className="mt-3 bg-amber-50/90 border-2 border-amber-300 rounded-xl px-3.5 sm:px-4 py-2.5 sm:py-3 flex items-start gap-2.5 shadow-sm">
                  <div className="w-6 h-6 rounded-lg bg-amber-200 border border-amber-300 flex items-center justify-center flex-shrink-0 text-amber-900 mt-0.5">
                    <MessageSquare size={13} className="text-amber-900" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider text-amber-950 bg-amber-200/90 px-2 py-0.5 rounded-md border border-amber-300">
                        Kitchen Request
                      </span>
                      <span className="text-[10px] sm:text-xs text-amber-900 font-bold font-mono bg-white px-2 py-0.5 rounded-md border border-amber-300">
                        Table {order.tableNumber}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-stone-900 font-bold mt-1.5 whitespace-pre-wrap leading-relaxed bg-white/80 p-2.5 rounded-lg border border-amber-200/80 shadow-inner">
                      "{order.specialInstructions?.trim() || order.notes?.trim()}"
                    </p>
                  </div>
                </div>
              )}

              {/* ─── Expand/Collapse Toggle ─── */}
              {showExpandButton && (
                <div className="mt-4 pt-3 border-t border-border">
                  <button
                    onClick={() => setExpandedOrders(prev => ({ ...prev, [order._id]: !isExpanded }))}
                    className="w-full flex items-center justify-center gap-1.5 py-1.5 text-[11px] sm:text-xs font-medium text-primary hover:text-primary-hover transition-colors duration-200 rounded-lg hover:bg-primary/5"
                  >
                    <span>{isExpanded ? 'Show Less' : 'View Details'}</span>
                    <ChevronDown size={14} className={`transform transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`} />
                  </button>
                </div>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Edit Order Modal */}
      {editingOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-border rounded-2xl w-full max-w-md p-5 shadow-xl space-y-4 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-stone-900">
                Edit Order #{editingOrder.orderNumber} (Table {editingOrder.tableNumber})
              </h3>
              <button onClick={() => setEditingOrder(null)} className="p-1 text-stone-400 hover:text-stone-700">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {editItems.map((it, idx) => (
                <div key={`${it.menuItemId}-${idx}`} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#FBF8F3] border border-border">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-stone-900 truncate">{it.name}</p>
                    <p className="text-[11px] text-stone-500">₹{it.price} each</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditItems((prev) =>
                          prev
                            .map((x, i) => (i === idx ? { ...x, quantity: x.quantity - 1 } : x))
                            .filter((x) => x.quantity > 0)
                        );
                      }}
                      className="w-7 h-7 rounded-lg bg-white border border-border flex items-center justify-center text-stone-700 hover:border-primary"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-6 text-center text-xs font-bold">{it.quantity}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setEditItems((prev) => prev.map((x, i) => (i === idx ? { ...x, quantity: x.quantity + 1 } : x)));
                      }}
                      className="w-7 h-7 rounded-lg bg-white border border-border flex items-center justify-center text-stone-700 hover:border-primary"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditItems((prev) => prev.filter((_, i) => i !== idx))}
                      className="w-7 h-7 rounded-lg bg-white border border-rose-200 flex items-center justify-center text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {menuList.length > 0 && (
              <div className="flex gap-2 pt-2 border-t border-border">
                <select
                  value={selectedAddItemId}
                  onChange={(e) => setSelectedAddItemId(e.target.value)}
                  className="flex-1 px-3 py-2 border border-border rounded-xl text-xs bg-white outline-none"
                >
                  <option value="">+ Add menu item...</option>
                  {menuList.map((m) => (
                    <option key={m._id} value={m._id}>
                      {m.name} (₹{m.price})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!selectedAddItemId}
                  onClick={() => {
                    const found = menuList.find((m) => m._id === selectedAddItemId);
                    if (!found) return;
                    setEditItems((prev) => {
                      const existingIdx = prev.findIndex((x) => x.menuItemId === found._id);
                      if (existingIdx >= 0) {
                        return prev.map((x, i) => (i === existingIdx ? { ...x, quantity: x.quantity + 1 } : x));
                      }
                      return [...prev, { menuItemId: found._id, name: found.name, price: found.price, quantity: 1 }];
                    });
                    setSelectedAddItemId("");
                  }}
                  className="px-3 py-2 rounded-xl bg-primary/10 text-primary font-bold text-xs hover:bg-primary/20 disabled:opacity-40"
                >
                  Add
                </button>
              </div>
            )}

            <div className="flex items-center justify-between pt-2 border-t border-border">
              <div>
                <span className="text-[11px] text-stone-500 block">New Total</span>
                <span className="text-base font-extrabold text-stone-900 font-mono">
                  ₹{editItems.reduce((s, it) => s + it.price * it.quantity, 0)}
                </span>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditingOrder(null)}
                  className="px-4 py-2 rounded-xl border border-border text-xs font-semibold text-stone-600"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={savingEdit || editItems.length === 0}
                  onClick={handleSaveEditOrder}
                  className="px-4 py-2 rounded-xl menu-primary-btn text-white text-xs font-bold disabled:opacity-50"
                >
                  {savingEdit ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}