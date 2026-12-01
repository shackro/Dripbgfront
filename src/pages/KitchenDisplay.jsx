import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle2, ChefHat, Clock3, Flame, LogOut } from 'lucide-react';
import { clearStaffSession, fetchStaffOrders, updateStaffOrderStatus } from '@/api/operations';
import useLiveStaffOrders from '@/hooks/useLiveStaffOrders';

const COLUMNS = [
  { status: 'pending', title: 'New tickets', next: 'preparing', action: 'Start preparing', icon: Clock3 },
  { status: 'preparing', title: 'On the line', next: 'ready', action: 'Mark order ready', icon: Flame },
  { status: 'ready', title: 'Ready for pickup', next: null, action: null, icon: CheckCircle2 },
];

function elapsedTime(timestamp, now) {
  const minutes = Math.max(0, Math.floor((now - timestamp) / 60000));
  return minutes < 1 ? 'Just now' : `${minutes}m`;
}

export default function KitchenDisplay() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [now, setNow] = useState(Date.now());
  const [error, setError] = useState('');
  const [busyOrderId, setBusyOrderId] = useState('');

  const refreshOrders = useCallback(async (signal) => {
    try {
      setOrders(await fetchStaffOrders({ signal }));
      setError('');
    } catch (requestError) {
      if (requestError.name !== 'AbortError') setError(requestError.message);
    }
  }, []);
  const liveUpdates = useLiveStaffOrders(refreshOrders);

  useEffect(() => {
    const controller = new AbortController();
    refreshOrders(controller.signal);
    const pollId = window.setInterval(() => refreshOrders(controller.signal), 60000);
    const clockId = window.setInterval(() => setNow(Date.now()), 15000);
    return () => {
      controller.abort();
      window.clearInterval(pollId);
      window.clearInterval(clockId);
    };
  }, [refreshOrders]);

  const advanceOrder = async (orderId, status) => {
    setBusyOrderId(orderId);
    try {
      const updated = await updateStaffOrderStatus(orderId, status);
      setOrders((current) => current.map((order) => order.id === updated.id ? updated : order));
      setError('');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyOrderId('');
    }
  };

  const logout = () => {
    clearStaffSession();
    navigate('/staff/login', { replace: true });
  };

  return (
    <main className="min-h-screen bg-[#09090b] p-4 text-white md:p-6">
      <div className="mx-auto flex max-w-[1800px] flex-col gap-5">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/90 px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-400 text-zinc-950">
              <ChefHat className="h-6 w-6" />
            </span>
            <div>
              <h1 className="text-lg font-black uppercase tracking-tight">Drip Kitchen</h1>
              <p className="mt-1 text-xs text-zinc-400">{orders.filter((order) => order.status !== 'served').length} active restaurant orders · live sync</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className={`rounded border px-2.5 py-1.5 text-[10px] font-black uppercase ${
              liveUpdates.status === 'connected'
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
            }`}>
              {liveUpdates.status === 'connected' ? 'Live updates' : liveUpdates.status === 'connecting' ? 'Connecting' : 'Reconnecting'}
            </span>
            <button type="button" onClick={logout} className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 px-3 py-2 text-xs font-bold hover:border-amber-400">
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </div>
        </header>

        {error && <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">{error}</p>}
        {liveUpdates.error && (
          <p role="status" className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
            Live updates unavailable: {liveUpdates.error} The order list will continue refreshing periodically while reconnecting.
          </p>
        )}

        <div className="grid gap-5 xl:grid-cols-3">
          {COLUMNS.map(({ status, title, next, action, icon: Icon }) => {
            const columnOrders = orders.filter((order) => order.status === status);
            return (
              <section key={status} aria-labelledby={`kitchen-${status}`}>
                <header className="mb-3 flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3">
                  <h2 id={`kitchen-${status}`} className="flex items-center gap-2 text-sm font-black uppercase tracking-wide text-amber-300">
                    <Icon className="h-4 w-4" /> {title}
                  </h2>
                  <span className="rounded-full bg-zinc-800 px-2.5 py-1 text-xs font-bold">{columnOrders.length}</span>
                </header>
                <div className="space-y-3">
                  {columnOrders.map((order) => (
                    <motion.article layout key={order.id} className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 shadow-xl">
                      <div className="flex items-start justify-between gap-3 border-b border-zinc-800 bg-zinc-900/90 p-4">
                        <div className="min-w-0">
                          <p className="font-mono text-lg font-black">#{order.id}</p>
                          <p className="mt-1 truncate text-xs text-zinc-400">{order.customerName} · {order.channel}</p>
                          <p className="mt-1 text-xs text-zinc-400">
                            {order.fulfillment === 'dine-in' ? `Table ${order.tableId}` : order.fulfillment === 'delivery' ? 'Delivery' : 'Takeaway'}
                          </p>
                        </div>
                        <span className="flex shrink-0 items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 font-mono text-xs font-black text-amber-300">
                          <Clock3 className="h-3.5 w-3.5" />{elapsedTime(order.createdAt, now)}
                        </span>
                      </div>
                      <ul className="space-y-2 p-4">
                        {order.items.map((item, index) => (
                          <li key={`${order.id}-${item.dishId}-${index}`} className="rounded-xl border border-zinc-800 bg-zinc-900/80 p-3">
                            <div className="flex items-start gap-2.5">
                              <span className="rounded bg-amber-400 px-2 py-0.5 font-mono text-xs font-black text-zinc-950">{item.qty}×</span>
                              <span className="text-sm font-extrabold leading-snug">{item.name}</span>
                            </div>
                            {item.spiceLevel && <p className="mt-2 pl-8 text-xs text-amber-200">Spice: {item.spiceLevel}</p>}
                            {item.specialInstructions && <p className="mt-2 pl-8 text-xs italic text-zinc-300">{item.specialInstructions}</p>}
                            {item.addons?.length > 0 && <p className="mt-2 pl-8 text-xs text-zinc-400">Extras: {item.addons.map((addon) => `${addon.quantity}× ${addon.name}`).join(', ')}</p>}
                          </li>
                        ))}
                      </ul>
                      {next ? (
                        <div className="border-t border-zinc-800 bg-zinc-900/60 p-3">
                          <button
                            type="button"
                            disabled={busyOrderId === order.id}
                            onClick={() => advanceOrder(order.id, next)}
                            className="w-full rounded-xl bg-amber-400 py-3.5 text-xs font-black uppercase tracking-widest text-zinc-950 transition hover:bg-amber-300 disabled:cursor-wait disabled:opacity-50"
                          >
                            {busyOrderId === order.id ? 'Updating…' : action}
                          </button>
                        </div>
                      ) : (
                        <p className="border-t border-zinc-800 bg-emerald-500/10 px-3 py-3 text-center text-xs font-black uppercase text-emerald-300">
                          Ready · waiting for staff handoff
                        </p>
                      )}
                    </motion.article>
                  ))}
                  {columnOrders.length === 0 && (
                    <p className="rounded-xl border-2 border-dashed border-zinc-800 py-10 text-center text-sm text-zinc-500">
                      No orders in this stage.
                    </p>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </main>
  );
}
