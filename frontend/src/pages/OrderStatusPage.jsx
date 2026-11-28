import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getOrder, payOrder, downloadBillPdf, getOrderReview, submitReview } from '../services/api';
import AppShell from '../components/ui/AppShell';
import { IconButton, PrimaryButton, SecondaryButton } from '../components/ui/Buttons';
import { RatingPill } from '../components/ui/Controls';
import { Download, ArrowLeft, CreditCard, CheckCircle2, Sparkles, Star } from 'lucide-react';
import toast from 'react-hot-toast';

const STATUS_STEPS = ['PENDING', 'CONFIRMED', 'PREPARING', 'READY', 'SERVED', 'COMPLETED'];

export default function OrderStatusPage() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [upiRef, setUpiRef] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const { data: order, isLoading } = useQuery({
    queryKey: ['order', orderId],
    queryFn: () => getOrder(orderId).then((r) => r.data),
    refetchInterval: 5000,
  });

  const { data: existingReview } = useQuery({
    queryKey: ['order-review', orderId],
    queryFn: () => getOrderReview(orderId).then((r) => r.data || null),
    enabled: !!order && order.paymentStatus === 'PAID',
  });

  const reviewMutation = useMutation({
    mutationFn: (payload) => submitReview(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['order-review', orderId] });
      if (order?.restaurantId) {
        qc.invalidateQueries({ queryKey: ['reviews', String(order.restaurantId)] });
      }
      toast.success('Thank you for your review!');
      setComment('');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Could not submit review'),
  });

  const payMutation = useMutation({
    mutationFn: (txId) => payOrder(orderId, txId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['order', orderId] });
      toast.success('UPI payment confirmed');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Payment failed'),
  });

  const handleDownloadPdf = async () => {
    try {
      const res = await downloadBillPdf(orderId);
      const url = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `bill-${orderId}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Could not download bill');
    }
  };

  if (isLoading) {
    return (
      <AppShell>
        <div className="max-w-xl mx-auto px-4 py-20 text-center text-[14px] text-[var(--ink-soft)]">Loading order…</div>
      </AppShell>
    );
  }
  if (!order) {
    return (
      <AppShell>
        <div className="max-w-xl mx-auto px-4 py-20 text-center text-[15px] text-[var(--tag-red-fg)]">Order not found.</div>
      </AppShell>
    );
  }

  const currentStep = Math.max(0, STATUS_STEPS.indexOf(order.status));
  const progressPct = ((currentStep + 1) / STATUS_STEPS.length) * 100;

  return (
    <AppShell>
      <div className="max-w-2xl mx-auto px-4 sm:px-6 pt-4 space-y-6">
        <div className="flex items-center gap-4">
          <IconButton label="Back to orders" onClick={() => navigate('/orders')}>
            <ArrowLeft size={20} strokeWidth={1.75} />
          </IconButton>
          <div>
            <h1 className="text-[28px] leading-[34px] font-extrabold text-[var(--ink)] tabular-nums">
              Order #{order.id}
            </h1>
            <p className="text-[14px] text-[var(--ink-soft)]">{order.restaurantName}</p>
          </div>
        </div>

        {/* Confirmation Header Card */}
        <section className="bg-[var(--surface)] rounded-[28px] p-8 shadow-resting text-center space-y-4">
          <div className="w-16 h-16 mx-auto rounded-full bg-[var(--accent-soft)] text-[var(--ink)] flex items-center justify-center">
            {order.paymentStatus === 'PAID' ? <CheckCircle2 size={28} /> : <Sparkles size={28} />}
          </div>
          <h2 className="text-[28px] font-extrabold text-[var(--ink)]">
            {order.status === 'COMPLETED' ? 'Order completed' : 'Order placed,'}{' '}
            <span className="text-[var(--ink-faint)]">{order.status.toLowerCase()}.</span>
          </h2>
          <div className="max-w-md mx-auto space-y-2">
            <div className="h-2.5 bg-[var(--surface-muted)] rounded-full overflow-hidden">
              <div className="h-full bg-[var(--accent)] rounded-full transition-all ease-cafe" style={{ width: `${progressPct}%` }} />
            </div>
            <p className="text-[13px] text-[var(--ink-soft)] tabular-nums">
              Payment: <span className="font-semibold text-[var(--ink)]">{order.paymentStatus}</span>
            </p>
          </div>
        </section>

        {/* Order Summary */}
        <section className="bg-[var(--surface)] rounded-[28px] p-6 shadow-resting space-y-4">
          <h3 className="text-[18px] font-bold text-[var(--ink)]">Order Summary</h3>
          <div className="space-y-2.5 text-[15px]">
            {order.items.map((item, i) => (
              <div key={i} className="flex justify-between text-[var(--ink-soft)] tabular-nums">
                <span>{item.itemName} × {item.quantity}</span>
                <span className="font-semibold text-[var(--ink)]">₹{item.subtotal}</span>
              </div>
            ))}
          </div>
          <div className="pt-4 border-t border-[var(--line)] space-y-1.5 text-[14px]">
            <div className="flex justify-between text-[var(--ink-soft)] tabular-nums">
              <span>Sub-total</span>
              <span>₹{order.totalAmount}</span>
            </div>
            {order.pointsRedeemed > 0 && (
              <div className="flex justify-between text-[var(--tag-green-fg)] tabular-nums">
                <span>Points redeemed ({order.pointsRedeemed})</span>
                <span>-₹{order.redemptionDiscount}</span>
              </div>
            )}
            <div className="flex justify-between text-[20px] font-bold text-[var(--ink)] pt-2 border-t border-[var(--line)] tabular-nums">
              <span>Total</span>
              <span>₹{order.amountPaid}</span>
            </div>
            {order.pointsEarned > 0 && (
              <p className="text-[13px] font-semibold text-[var(--tag-green-fg)] text-right tabular-nums">
                +{order.pointsEarned} reward points earned
              </p>
            )}
          </div>
        </section>

        {/* UPI Payment */}
        {order.paymentStatus === 'PENDING' && (
          <section className="bg-[var(--surface)] rounded-[28px] p-6 shadow-resting space-y-4">
            <div className="flex items-center gap-2 text-[16px] font-bold text-[var(--ink)]">
              <CreditCard size={18} /> Pay via UPI
            </div>
            <div>
              <label className="block text-[13px] font-semibold text-[var(--ink)] mb-1.5">
                UPI Transaction Reference
              </label>
              <input
                type="text"
                value={upiRef}
                onChange={(e) => setUpiRef(e.target.value)}
                placeholder="UPI-123456 (leave blank to auto-generate demo ref)"
                className="w-full h-[56px] bg-[var(--surface-muted)] rounded-[16px] px-4 text-[15px] text-[var(--ink)]"
              />
            </div>
            <PrimaryButton
              withArrow
              onClick={() => payMutation.mutate(upiRef.trim() || `UPI-${Date.now()}`)}
              disabled={payMutation.isPending}
              className="w-full justify-between"
            >
              {payMutation.isPending ? 'Processing…' : `Pay ₹${order.amountPaid} via UPI`}
            </PrimaryButton>
          </section>
        )}

        {/* Customer Feedback & Review (unlocked after payment) */}
        {order.paymentStatus === 'PAID' && (
          <section className="bg-[var(--surface)] rounded-[28px] p-6 shadow-resting space-y-4">
            {existingReview ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[18px] font-bold text-[var(--ink)]">Your Review</h3>
                  <RatingPill value={String(existingReview.rating)} />
                </div>
                <p className="text-[14px] leading-[22px] text-[var(--ink-soft)] max-w-[60ch]">
                  {existingReview.comment}
                </p>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  reviewMutation.mutate({ orderId: order.id, rating, comment });
                }}
                className="space-y-4"
              >
                <div>
                  <h3 className="text-[18px] font-bold text-[var(--ink)]">Rate the food &amp; experience</h3>
                  <p className="text-[13px] text-[var(--ink-soft)] mt-0.5">
                    Help other customers know what to order at {order.restaurantName}.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      aria-label={`Rate ${star} stars`}
                      onClick={() => setRating(star)}
                      className="w-11 h-11 rounded-full bg-[var(--surface-muted)] hover:bg-[var(--accent-soft)] inline-flex items-center justify-center transition-colors ease-cafe"
                    >
                      <Star
                        size={20}
                        className={
                          star <= rating
                            ? 'fill-[var(--accent)] text-[var(--accent)]'
                            : 'text-[var(--ink-faint)]'
                        }
                      />
                    </button>
                  ))}
                </div>

                <div>
                  <label htmlFor="order-review-comment" className="block text-[13px] font-semibold text-[var(--ink)] mb-1.5">
                    Your Feedback
                  </label>
                  <textarea
                    id="order-review-comment"
                    required
                    rows={3}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="How was the taste, portion, and service?"
                    className="w-full bg-[var(--surface-muted)] rounded-[16px] px-4 py-3 text-[14px] text-[var(--ink)] resize-none"
                  />
                </div>

                <PrimaryButton withArrow type="submit" disabled={reviewMutation.isPending} className="w-full justify-between">
                  {reviewMutation.isPending ? 'Submitting…' : 'Submit Review'}
                </PrimaryButton>
              </form>
            )}
          </section>
        )}

        <div className="flex flex-col sm:flex-row gap-3">
          <SecondaryButton onClick={handleDownloadPdf} className="flex-1">
            <Download size={17} /> Download Bill (PDF)
          </SecondaryButton>
          <button
            type="button"
            onClick={() => navigate('/restaurants')}
            className="h-[56px] px-6 text-[15px] font-semibold text-[var(--ink-soft)] hover:text-[var(--ink)]"
          >
            Continue ordering
          </button>
        </div>
        {order.paymentStatus === 'PAID' && (
          <p className="text-[12px] text-[var(--ink-soft)] text-center">
            Your PDF bill includes a signed QR code containing all order details so the cafe can verify your payment.
          </p>
        )}
      </div>
    </AppShell>
  );
}
