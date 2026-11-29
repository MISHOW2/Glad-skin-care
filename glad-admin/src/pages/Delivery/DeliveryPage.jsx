import { useEffect, useState } from 'react';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Button from '../../components/ui/Button.jsx';
import Icon from '../../components/ui/Icon.jsx';
import Skeleton from '../../components/ui/Skeleton.jsx';
import DeliveryRow from './DeliveryRow.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { useToast } from '../../context/ToastContext.jsx';
import { getDeliveryOptions, saveDeliveryOptions } from '../../api/delivery.js';
import { centsToRands, randsToCents } from '../../utils/format.js';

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
  const removeRow = (id) => setRows((list) => list.filter((r) => r.id !== id));
  const moveRow = (index, direction) =>
    setRows((list) => {
      const copy = [...list];
      [copy[index], copy[index + direction]] = [copy[index + direction], copy[index]];
      return copy;
    });
  const addRow = () =>
    setRows((list) => [...list, { id: `option-${Date.now()}`, name: '', estimate: '', price: '0.00', active: true }]);

  const save = async () => {
    if (rows.some((r) => !r.name.trim() || !r.estimate.trim())) {
      toast('Every option needs a name and estimated time.', 'error');
      return;
    }
    setSaving(true);
    try {
      await saveDeliveryOptions(rows.map((r) => ({ ...r, price: randsToCents(r.price) })));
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
          : rows.map((row, i) => (
              <DeliveryRow
                key={row.id}
                option={row}
                isFirst={i === 0}
                isLast={i === rows.length - 1}
                onChange={(next) => updateRow(row.id, next)}
                onMove={(dir) => moveRow(i, dir)}
                onRemove={() => removeRow(row.id)}
              />
            ))}
      </div>

      {!loading && (
        <Button variant="outline" onClick={addRow} className="add-option">
          <Icon name="plus" size={16} /> Add delivery option
        </Button>
      )}
    </>
  );
}
