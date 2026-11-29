import { useEffect, useState } from 'react';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Button from '../../components/ui/Button.jsx';
import Skeleton from '../../components/ui/Skeleton.jsx';
import DeliveryRow from './DeliveryRow.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { useToast } from '../../context/ToastContext.jsx';
import { getDeliveryOptions, saveDeliveryOptions } from '../../api/delivery.js';
import { centsToRands } from '../../utils/format.js';

function parseDeliveryPrice(value) {
  const price = String(value).trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(price)) return null;
  const cents = Number(price) * 100;
  return Number.isSafeInteger(cents) && cents >= 0 ? cents : null;
}

export default function DeliveryPage() {
  const { data, loading, error } = useAsync(getDeliveryOptions, []);
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [saving, setSaving] = useState(false);

  // Copy server data into editable local state (prices become rands strings)
  useEffect(() => {
    if (data) setRows(data.map((o) => ({ ...o, price: centsToRands(o.price) })));
  }, [data]);

  const updateRow = (id, next) => setRows((list) => list.map((r) => (r.id === id ? next : r)));
  const save = async () => {
    const prices = rows.map((row) => parseDeliveryPrice(row.price));
    if (rows.some((row) => !row.name.trim() || !row.estimate.trim())) {
      toast('Every option needs a name and estimated time.', 'error');
      return;
    }
    if (prices.some((price) => price === null)) {
      toast('Enter a valid delivery price of zero or more.', 'error');
      return;
    }
    setSaving(true);
    try {
      await saveDeliveryOptions(rows.map((row, index) => ({ ...row, price: prices[index] })));
      toast('Delivery options saved');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (error) return <p className="page-error">Couldn’t load delivery options: {error.message}</p>;

  return (
    <>
      <PageHeader
        title="Delivery Options"
        subtitle="Manage your delivery and collection options. These will be shown at checkout."
        crumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Delivery' }]}
        actions={<Button onClick={save} loading={saving}>Save Changes</Button>}
      />

      <div className="stack">
        {loading && !data
          ? Array.from({ length: 3 }, (_, i) => <Skeleton key={i} height={96} radius={16} />)
          : rows.map((row) => (
              <DeliveryRow
                key={row.id}
                option={row}
                onChange={(next) => updateRow(row.id, next)}
              />
            ))}
      </div>
    </>
  );
}
