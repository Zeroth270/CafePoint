import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { verifyBill } from '../services/api';
import AppShell from '../components/ui/AppShell';
import { IconButton, PrimaryButton } from '../components/ui/Buttons';
import { ArrowLeft, CheckCircle2, ShieldAlert, QrCode } from 'lucide-react';
import toast from 'react-hot-toast';

export default function VerifyBillPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [qrInput, setQrInput] = useState('');
  const [orderId, setOrderId] = useState(searchParams.get('orderId') || '');
  const [sig, setSig] = useState(searchParams.get('sig') || '');
  const [result, setResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const runVerification = async (idToCheck, sigToCheck) => {
    if (!idToCheck || !sigToCheck) return;
    setLoading(true);
    setErrorMsg('');
    setResult(null);
    try {
      const { data } = await verifyBill(idToCheck, sigToCheck);
      setResult(data);
    } catch (err) {
      const msg = err.response?.data?.message || 'Verification failed or unauthorized for this cafe.';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const paramId = searchParams.get('orderId');
    const paramSig = searchParams.get('sig');
    if (paramId && paramSig) {
      let active = true;
      verifyBill(paramId, paramSig)
        .then(({ data }) => { if (active) setResult(data); })
        .catch((err) => {
          if (active) {
            const msg = err.response?.data?.message || 'Verification failed or unauthorized for this cafe.';
            setErrorMsg(msg);
          }
        });
      return () => { active = false; };
    }
  }, [searchParams]);

  const handlePasteQr = (val) => {
    setQrInput(val);
    try {
      const url = new URL(val.trim());
      const id = url.searchParams.get('orderId');
      const s = url.searchParams.get('sig');
      if (id) setOrderId(id);
      if (s) setSig(s);
    } catch {
      // Not a full URL; user can enter Order ID and signature directly
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    runVerification(orderId.trim(), sig.trim());
  };

  return (
    <AppShell>
      <div className="max-w-2xl mx-auto px-4 sm:px-6 pt-4 space-y-6">
        <div className="flex items-center gap-4">
          <IconButton label="Back" onClick={() => navigate('/restaurants')}>
            <ArrowLeft size={20} strokeWidth={1.75} />
          </IconButton>
          <div>
            <h1 className="text-[28px] leading-[34px] font-extrabold text-[var(--ink)]">
              Verify Payment QR, <span className="text-[var(--ink-faint)]">bill check.</span>
            </h1>
          </div>
        </div>

        <section className="bg-[var(--surface)] rounded-[28px] p-6 shadow-resting space-y-4">
          <div className="flex items-center gap-2 text-[16px] font-bold text-[var(--ink)]">
            <QrCode size={18} /> Scan or Paste Bill QR
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="qr-url" className="block text-[13px] font-semibold text-[var(--ink)] mb-1.5">
                Scanned QR Link (optional)
              </label>
              <input
                id="qr-url"
                type="text"
                value={qrInput}
                onChange={(e) => handlePasteQr(e.target.value)}
                placeholder="Paste scanned QR URL to auto-fill Order ID & Signature"
                className="w-full h-[56px] bg-[var(--surface-muted)] rounded-[16px] px-4 text-[14px] text-[var(--ink)]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="verify-order-id" className="block text-[13px] font-semibold text-[var(--ink)] mb-1.5">
                  Order ID
                </label>
                <input
                  id="verify-order-id"
                  type="number"
                  required
                  value={orderId}
                  onChange={(e) => setOrderId(e.target.value)}
                  placeholder="e.g. 42"
                  className="w-full h-[56px] bg-[var(--surface-muted)] rounded-[16px] px-4 text-[15px] text-[var(--ink)] tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="verify-sig" className="block text-[13px] font-semibold text-[var(--ink)] mb-1.5">
                  QR Signature
                </label>
                <input
                  id="verify-sig"
                  type="text"
                  required
                  value={sig}
                  onChange={(e) => setSig(e.target.value)}
                  placeholder="16-char signature"
                  className="w-full h-[56px] bg-[var(--surface-muted)] rounded-[16px] px-4 text-[15px] text-[var(--ink)]"
                />
              </div>
            </div>

            <PrimaryButton withArrow type="submit" disabled={loading} className="w-full justify-between">
              {loading ? 'Verifying…' : 'Verify Bill Payment'}
            </PrimaryButton>
          </form>
        </section>

        {errorMsg && (
          <div className="rounded-[20px] bg-[var(--tag-red-bg)] text-[var(--tag-red-fg)] p-5 flex items-center gap-3 text-[14px] font-semibold">
            <ShieldAlert size={20} />
            <span>{errorMsg}</span>
          </div>
        )}

        {result && (
          <section className="bg-[var(--surface)] rounded-[28px] p-6 shadow-resting space-y-5">
            <div
              className={`rounded-[20px] p-4 flex items-center gap-3 ${
                result.valid
                  ? 'bg-[var(--tag-green-bg)] text-[var(--tag-green-fg)]'
                  : 'bg-[var(--tag-red-bg)] text-[var(--tag-red-fg)]'
              }`}
            >
              {result.valid ? <CheckCircle2 size={22} /> : <ShieldAlert size={22} />}
              <div>
                <p className="text-[16px] font-bold">
                  {result.valid ? 'Payment Verified' : 'Invalid or Unpaid Bill'}
                </p>
                <p className="text-[12px]">
                  Signature: {result.signatureValid ? 'Authentic' : 'Mismatch'} · Status: {result.paymentStatus}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-[14px]">
              <div>
                <p className="text-[12px] text-[var(--ink-faint)]">Cafe</p>
                <p className="font-bold text-[var(--ink)]">{result.restaurantName}</p>
              </div>
              <div>
                <p className="text-[12px] text-[var(--ink-faint)]">Customer</p>
                <p className="font-bold text-[var(--ink)]">{result.customerName}</p>
              </div>
              <div>
                <p className="text-[12px] text-[var(--ink-faint)]">Amount Paid</p>
                <p className="font-bold text-[var(--ink)] tabular-nums">₹{result.amountPaid}</p>
              </div>
              <div>
                <p className="text-[12px] text-[var(--ink-faint)]">UPI Reference</p>
                <p className="font-bold text-[var(--ink)]">{result.upiTransactionId || 'N/A'}</p>
              </div>
            </div>

            {result.items && result.items.length > 0 && (
              <div className="pt-4 border-t border-[var(--line)] space-y-2 text-[14px]">
                <p className="font-semibold text-[var(--ink)]">Order Items (#{result.orderId})</p>
                {result.items.map((item, i) => (
                  <div key={i} className="flex justify-between text-[var(--ink-soft)] tabular-nums">
                    <span>{item.itemName} × {item.quantity}</span>
                    <span className="font-semibold text-[var(--ink)]">₹{item.subtotal}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    </AppShell>
  );
}
