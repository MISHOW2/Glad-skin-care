import PageHeader from '../../components/ui/PageHeader.jsx';
import Button from '../../components/ui/Button.jsx';
import Icon from '../../components/ui/Icon.jsx';
import Toggle from '../../components/ui/Toggle.jsx';
import ProductThumb from '../../components/ui/ProductThumb.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { SkeletonRows } from '../../components/ui/Skeleton.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { useToast } from '../../context/ToastContext.jsx';
import { getProducts, setProductVisibility } from '../../api/products.js';
import { formatPrice } from '../../utils/format.js';

export default function ProductsPage() {
  const { data: products, loading, error, reload } = useAsync(getProducts, []);
  const toast = useToast();

  const toggleVisible = async (product, visible) => {
    try {
      await setProductVisibility(product.id, visible);
      await reload();
      toast(`${product.name} is now ${visible ? 'visible' : 'hidden'}`);
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  if (error) return <p className="page-error">Couldn’t load products: {error.message}</p>;

  return (
    <>
      <PageHeader
        title="Products"
        subtitle="Add, edit or hide products from your online store."
        actions={
          <Button to="/products/new">
            <Icon name="plus" size={18} /> Add Product
          </Button>
        }
      />

      <section className="card">
        {!loading && products.length === 0 ? (
          <EmptyState title="No products yet" text="Add your first product to start selling." actionLabel="Add Product" actionTo="/products/new" />
        ) : (
          <div className="table-wrap">
            <table className="table table--products">
              <thead>
                <tr><th>Product</th><th>Size</th><th>Price</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {loading && !products ? (
                  <SkeletonRows rows={5} cols={5} />
                ) : (
                  products.map((product) => (
                    <tr key={product.id}>
                      <td>
                        <div className="item-cell">
                          <ProductThumb src={product.image} name={product.name} size={64} />
                          <div>
                            <strong className="serif">{product.name}</strong>
                            <small className="table__sub">{product.shortDescription}</small>
                          </div>
                        </div>
                      </td>
                      <td>{product.size}</td>
                      <td><strong>{formatPrice(product.price)}</strong></td>
                      <td>
                        <Toggle
                          checked={product.visible}
                          onChange={(v) => toggleVisible(product, v)}
                          label={`Show ${product.name} in store`}
                          labelOn="Visible"
                          labelOff="Hidden"
                        />
                      </td>
                      <td>
                        <Button to={`/products/${product.id}`} variant="outline" size="sm">
                          <Icon name="edit" size={14} /> Edit
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
