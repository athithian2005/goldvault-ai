import React, { useMemo, useState } from 'react';
import axios from 'axios';
import { AlertCircle, CheckCircle, ShieldCheck, Zap } from 'lucide-react';

const TENURE_MONTHS = 12;

function addMonths(dateStr, months) {
  if (!dateStr) return '';
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return '';
  d.setMonth(d.getMonth() + months);
  return d.toISOString().slice(0, 10);
}

export default function CustomerLoanEntry() {
  const inputClass =
    'w-full bg-black/40 border border-white/5 focus:border-indigo-500/50 rounded-2xl px-5 py-3.5 text-white transition-all outline-none';
  const [form, setForm] = useState({
    ticket_number: '',
    name: '',
    mobile: '',
    place: '',
    gold_type: 'GOLD',
    weight: '',
    damage: '',
    interest_rate: '2.00',
    start_date: new Date().toISOString().slice(0, 10),
    principal_amount: '',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const endingDatePreview = useMemo(
    () => addMonths(form.start_date, TENURE_MONTHS),
    [form.start_date]
  );

  const overallAmountPreview = useMemo(() => {
    const principal = parseFloat(form.principal_amount || '0');
    const rate = parseFloat(form.interest_rate || '0') / 100;
    if (!principal || !Number.isFinite(principal) || !Number.isFinite(rate)) return '0.00';
    const total = principal + principal * rate * TENURE_MONTHS;
    return total.toFixed(2);
  }, [form.principal_amount, form.interest_rate]);

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (
      !form.ticket_number ||
      !form.name ||
      !form.mobile ||
      !form.place ||
      !form.gold_type ||
      !form.weight ||
      !form.interest_rate ||
      !form.start_date ||
      !form.principal_amount
    ) {
      setError('Please fill all required fields.');
      return;
    }

    try {
      setLoading(true);
      const payload = {
        ...form,
        weight: parseFloat(form.weight),
        interest_rate: parseFloat(form.interest_rate),
        principal_amount: parseFloat(form.principal_amount),
      };
      const res = await axios.post('/api/new-entries/', payload);
      setSuccess(`Saved successfully. Overall amount: ${res.data.overall_amount}`);
      setForm({
        ticket_number: '',
        name: '',
        mobile: '',
        place: '',
        gold_type: 'GOLD',
        weight: '',
        damage: '',
        interest_rate: '2.00',
        start_date: new Date().toISOString().slice(0, 10),
        principal_amount: '',
      });
    } catch (err) {
      const apiError = err.response?.data;
      if (apiError && typeof apiError === 'object') {
        const first = Object.values(apiError)[0];
        setError(Array.isArray(first) ? first[0] : String(first));
      } else {
        setError('Failed to save entry.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div>
        <h1 className="text-4xl font-black text-white tracking-tighter flex items-center gap-3 uppercase">
          <Zap className="text-indigo-500 fill-indigo-500/20" size={32} />
          New <span className="text-indigo-500">Entry</span>
        </h1>
        <p className="text-gray-500 font-mono text-[10px] tracking-[0.2em] uppercase mt-1">
          Ticket Structure With Auto-Calculated Closing Values
        </p>
      </div>

      {error && (
        <div className="glass-panel-dark border border-red-900/50 bg-red-900/10 p-4 rounded-xl flex items-center gap-3 text-red-400">
          <AlertCircle size={20} /> <span className="font-semibold text-sm">{error}</span>
        </div>
      )}

      {success && (
        <div className="glass-panel-dark border border-emerald-900/50 bg-emerald-900/10 p-4 rounded-xl flex items-center gap-3 text-emerald-400">
          <CheckCircle size={20} /> <span className="font-semibold text-sm">{success}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white/[0.02] border border-white/5 rounded-[2.5rem] p-8 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Field label="Ticket Number" required>
            <input name="ticket_number" value={form.ticket_number} onChange={onChange} className={inputClass} placeholder="TKT-2026-001" />
          </Field>

          <Field label="Name" required>
            <input name="name" value={form.name} onChange={onChange} className={inputClass} placeholder="Customer Name" />
          </Field>

          <Field label="Mobile Number" required>
            <input name="mobile" value={form.mobile} onChange={onChange} className={inputClass} placeholder="+91XXXXXXXXXX" />
          </Field>

          <Field label="Place" required>
            <input name="place" value={form.place} onChange={onChange} className={inputClass} placeholder="Address / Location" />
          </Field>

          <Field label="Item Type" required>
            <select name="gold_type" value={form.gold_type} onChange={onChange} className={inputClass}>
              <option value="GOLD">Gold</option>
              <option value="SILVER">Silver</option>
            </select>
          </Field>

          <Field label="Weight (grams)" required>
            <input type="number" step="0.01" name="weight" value={form.weight} onChange={onChange} className={inputClass} placeholder="0.00" />
          </Field>

          <Field label="Damage">
            <input name="damage" value={form.damage} onChange={onChange} className={inputClass} placeholder="Optional notes" />
          </Field>

          <Field label="Interest Percentage (per month)" required>
            <input type="number" step="0.01" name="interest_rate" value={form.interest_rate} onChange={onChange} className={inputClass} placeholder="2.00" />
          </Field>

          <Field label="Starting Date" required>
            <input type="date" name="start_date" value={form.start_date} onChange={onChange} className={inputClass} />
          </Field>

          <Field label="Amount" required>
            <input type="number" step="0.01" name="principal_amount" value={form.principal_amount} onChange={onChange} className={inputClass} placeholder="10000" />
          </Field>

          <Field label={`Ending Date (Auto - ${TENURE_MONTHS} months)`}>
            <input value={endingDatePreview} readOnly className={`${inputClass} opacity-80`} />
          </Field>

          <div className="md:col-span-2">
            <Field label="Overall Amount (Auto)">
              <input value={overallAmountPreview} readOnly className={`${inputClass} text-emerald-300 font-bold`} />
            </Field>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-white text-indigo-600 py-4 rounded-2xl font-black text-sm flex items-center justify-center gap-2 hover:bg-gray-100 transition-all active:scale-95 shadow-xl disabled:opacity-50"
        >
          {loading ? 'SAVING...' : <><ShieldCheck size={18} /> SAVE ENTRY</>}
        </button>
      </form>
    </div>
  );
}

function Field({ label, children, required = false }) {
  return (
    <div className="space-y-2">
      <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest ml-1 transition-colors">
        {label} {required ? '*' : ''}
      </label>
      {children}
    </div>
  );
}
