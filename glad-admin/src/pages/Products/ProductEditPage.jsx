import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Button from '../../components/ui/Button.jsx';
import Field from '../../components/ui/Field.jsx';
import Skeleton from '../../components/ui/Skeleton.jsx';
import IngredientsInput from './IngredientsInput.jsx';
import ImageUrlField from './ImageUrlField.jsx';
import { getProduct, saveProduct } from '../../api/products.js';
import { useToast } from '../../context/ToastContext.jsx';
import { centsToRands, randsToCents } from '../../utils/format.js';

const EMPTY_FORM = {
  name: '', size: '', price: '', shortDescription: '', description: '', ingredients: [], image: '', visible: true,
};

export default function ProductEditPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (id === 'new') {
      navigate('/not-found', { replace: true });
      return;
    }
    getProduct(id)
      .then((product) => setForm({
        ...product,
        ingredients: product.ingredients || [],
        price: centsToRands(product.price),
      }))
      .catch((err) => {
        toast(err.message, 'error');
        navigate('/products', { replace: true });
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const validate = () => {
    const next = {};
    if (!form.name.trim()) next.name = 'Product name is required';
    if (!form.size.trim()) next.size = 'Product size is required';
    if (!(randsToCents(form.price) > 0)) next.price = 'Enter a price above R0';
    if (!form.shortDescription.trim()) next.shortDescription = 'Short description is required';
    if (!form.description.trim()) next.description = 'Long description is required';
    if (form.image.trim()) {
      try {
        if (new URL(form.image).protocol !== 'https:') next.image = 'Image URL must use HTTPS';
      } catch {
        next.image = 'Enter a valid HTTPS image URL';
      }
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      await saveProduct({ ...form, price: randsToCents(form.price) });
      toast('Product saved successfully');
      navigate('/products');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Edit Product"
        subtitle="Update product details, pricing, and content."
        crumbs={[
          { label: 'Products', to: '/products' },
          { label: form.name || '…' },
          { label: 'Edit' },
        ]}
      />

      {loading ? (
        <Skeleton height={480} radius={16} />
      ) : (
        <form className="card product-form" onSubmit={handleSubmit} noValidate>
          <ImageUrlField
            value={form.image}
            name={form.name}
            onChange={(image) => setForm((f) => ({ ...f, image }))}
            error={errors.image}
          />

          <div className="product-form__fields">
            <div className="grid-2">
              <Field label="Product Name" required value={form.name} onChange={set('name')} error={errors.name} />
              <Field label="Size" required value={form.size} onChange={set('size')} placeholder="250 ml" />
              <Field label="Price (ZAR)" required inputMode="decimal" value={form.price} onChange={set('price')} placeholder="149.00" error={errors.price} />
              <Field label="Short Description" required value={form.shortDescription} onChange={set('shortDescription')} error={errors.shortDescription} />
            </div>

            <Field label="Long Description" required as="textarea" rows={5} value={form.description} onChange={set('description')} error={errors.description} />

            <IngredientsInput
              value={form.ingredients}
              onChange={(ingredients) => setForm((f) => ({ ...f, ingredients }))}
            />

            <div className="form-actions">
              <Button type="button" variant="outline" onClick={() => navigate('/products')}>Cancel</Button>
              <Button type="submit" loading={saving}>Save Changes</Button>
            </div>
          </div>
        </form>
      )}
    </>
  );
}
