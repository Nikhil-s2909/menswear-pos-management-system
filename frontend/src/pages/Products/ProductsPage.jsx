import React, { useState, useEffect } from 'react';
import client from '../../api/client';
import { useShop } from '../../context/ShopContext';
import { Shirt, Plus, Search, Layers, Tag, X, Edit, Eye, Check } from 'lucide-react';

export const ProductsPage = () => {
  const { shopSettings, showToast } = useShop();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [sizes, setSizes] = useState([]);
  const [colors, setColors] = useState([]);
  const [loading, setLoading] = useState(true);

  // New Product Modal
  const [showModal, setShowModal] = useState(false);
  const [newProduct, setNewProduct] = useState({
    name: '',
    sku: '',
    barcode: '',
    category: '',
    brand: '',
    mrp: '',
    purchase_price: '',
    selling_price: '',
    gst_percent: '5.00',
    min_stock_level: '5'
  });

  // Selected Product for Variant View
  const [viewProduct, setViewProduct] = useState(null);

  useEffect(() => {
    fetchProductsData();
  }, []);

  const fetchProductsData = async () => {
    try {
      const [prodRes, catRes, brandRes, sizeRes, colorRes] = await Promise.all([
        client.get('/catalog/products/'),
        client.get('/catalog/categories/'),
        client.get('/catalog/brands/'),
        client.get('/catalog/sizes/'),
        client.get('/catalog/colors/')
      ]);
      setProducts(prodRes.data.results || prodRes.data);
      setCategories(catRes.data.results || catRes.data);
      setBrands(brandRes.data.results || brandRes.data);
      setSizes(sizeRes.data.results || sizeRes.data);
      setColors(colorRes.data.results || colorRes.data);
    } catch (err) {
      console.error('Failed to load products data:', err);
      showToast('Error loading catalog data', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...newProduct,
        mrp: parseFloat(newProduct.mrp),
        purchase_price: parseFloat(newProduct.purchase_price),
        selling_price: parseFloat(newProduct.selling_price),
        gst_percent: parseFloat(newProduct.gst_percent),
        min_stock_level: parseInt(newProduct.min_stock_level)
      };
      const res = await client.post('/catalog/products/', payload);
      setProducts([res.data, ...products]);
      setShowModal(false);
      showToast('Product added successfully!', 'success');
    } catch (err) {
      console.error('Create product failed:', err);
      showToast('Failed to create product', 'error');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text-primary)' }}>Products Catalog & Variants</h1>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Manage clothing items, sizes, colors, and SKUs</p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          style={{
            padding: '12px 18px',
            borderRadius: 'var(--radius-md)',
            background: 'var(--accent-primary)',
            color: '#ffffff',
            border: 'none',
            fontWeight: '600',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            boxShadow: 'var(--shadow-glow)'
          }}
        >
          <Plus size={18} /> Add New Product
        </button>
      </div>

      {/* Products Data Table */}
      <div className="glass-panel" style={{ padding: '20px', borderRadius: 'var(--radius-lg)', overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
              <th style={{ padding: '12px' }}>Product Name</th>
              <th style={{ padding: '12px' }}>SKU</th>
              <th style={{ padding: '12px' }}>Category</th>
              <th style={{ padding: '12px' }}>Brand</th>
              <th style={{ padding: '12px' }}>Selling Price</th>
              <th style={{ padding: '12px' }}>Cost Price</th>
              <th style={{ padding: '12px' }}>Stock Qty</th>
              <th style={{ padding: '12px' }}>Variants</th>
              <th style={{ padding: '12px' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                <td style={{ padding: '14px', fontWeight: '600', color: 'var(--text-primary)' }}>{p.name}</td>
                <td style={{ padding: '14px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{p.sku}</td>
                <td style={{ padding: '14px' }}>
                  <span style={{ padding: '3px 8px', borderRadius: 'var(--radius-full)', background: 'rgba(37, 99, 235, 0.15)', color: 'var(--accent-primary)', fontSize: '12px', fontWeight: '600' }}>
                    {p.category_name}
                  </span>
                </td>
                <td style={{ padding: '14px', color: 'var(--text-secondary)' }}>{p.brand_name || 'N/A'}</td>
                <td style={{ padding: '14px', fontWeight: '700', color: 'var(--accent-emerald)' }}>
                  {shopSettings.currency_symbol} {parseFloat(p.selling_price).toFixed(2)}
                </td>
                <td style={{ padding: '14px', color: 'var(--text-muted)' }}>
                  {shopSettings.currency_symbol} {parseFloat(p.purchase_price).toFixed(2)}
                </td>
                <td style={{ padding: '14px', fontWeight: '700' }}>
                  <span style={{ color: p.total_stock <= p.min_stock_level ? 'var(--accent-rose)' : 'var(--text-primary)' }}>
                    {p.total_stock}
                  </span>
                </td>
                <td style={{ padding: '14px', color: 'var(--text-secondary)' }}>{p.variants?.length || 0} Variants</td>
                <td style={{ padding: '14px' }}>
                  <button
                    onClick={() => setViewProduct(p)}
                    style={{ padding: '6px 12px', borderRadius: 'var(--radius-md)', background: 'var(--bg-tertiary)', border: 'none', color: 'var(--text-primary)', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px' }}
                  >
                    <Eye size={14} /> View Matrix
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal: View Variants Matrix */}
      {viewProduct && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="glass-panel" style={{ width: '600px', padding: '24px', borderRadius: 'var(--radius-lg)', background: 'var(--bg-card)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: '700' }}>Variant Matrix: {viewProduct.name}</h3>
              <button onClick={() => setViewProduct(null)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
                  <th style={{ padding: '8px' }}>Size</th>
                  <th style={{ padding: '8px' }}>Color</th>
                  <th style={{ padding: '8px' }}>SKU</th>
                  <th style={{ padding: '8px' }}>Barcode</th>
                  <th style={{ padding: '8px' }}>Stock</th>
                  <th style={{ padding: '8px' }}>Price</th>
                </tr>
              </thead>
              <tbody>
                {viewProduct.variants?.map((v) => (
                  <tr key={v.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '10px', fontWeight: '600' }}>{v.size_name}</td>
                    <td style={{ padding: '10px' }}>{v.color_name}</td>
                    <td style={{ padding: '10px', fontFamily: 'var(--font-mono)' }}>{v.sku}</td>
                    <td style={{ padding: '10px', fontFamily: 'var(--font-mono)' }}>{v.barcode}</td>
                    <td style={{ padding: '10px', fontWeight: '700', color: v.stock_quantity > 0 ? 'var(--accent-emerald)' : 'var(--accent-rose)' }}>
                      {v.stock_quantity}
                    </td>
                    <td style={{ padding: '10px', fontWeight: '700' }}>{shopSettings.currency_symbol} {parseFloat(v.selling_price).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Create Product */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="glass-panel" style={{ width: '500px', padding: '24px', borderRadius: 'var(--radius-lg)', background: 'var(--bg-card)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: '700' }}>Add New Men's Apparel Item</h3>
              <button onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateProduct} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
              <div style={{ gridColumn: 'span 2' }}>
                <label style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-secondary)' }}>Product Name</label>
                <input
                  type="text"
                  required
                  value={newProduct.name}
                  onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                  placeholder="e.g. Linen Casual Shirt"
                  style={{ width: '100%', padding: '10px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-secondary)' }}>Product SKU</label>
                <input
                  type="text"
                  required
                  value={newProduct.sku}
                  onChange={(e) => setNewProduct({ ...newProduct, sku: e.target.value })}
                  placeholder="SHIRT-LIN-001"
                  style={{ width: '100%', padding: '10px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-secondary)' }}>Barcode</label>
                <input
                  type="text"
                  value={newProduct.barcode}
                  onChange={(e) => setNewProduct({ ...newProduct, barcode: e.target.value })}
                  placeholder="8901234567..."
                  style={{ width: '100%', padding: '10px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-secondary)' }}>Category</label>
                <select
                  required
                  value={newProduct.category}
                  onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value })}
                  style={{ width: '100%', padding: '10px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}
                >
                  <option value="">Select Category</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-secondary)' }}>Brand</label>
                <select
                  value={newProduct.brand}
                  onChange={(e) => setNewProduct({ ...newProduct, brand: e.target.value })}
                  style={{ width: '100%', padding: '10px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}
                >
                  <option value="">Select Brand</option>
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-secondary)' }}>Purchase Price</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={newProduct.purchase_price}
                  onChange={(e) => setNewProduct({ ...newProduct, purchase_price: e.target.value })}
                  style={{ width: '100%', padding: '10px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-secondary)' }}>Selling Price</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={newProduct.selling_price}
                  onChange={(e) => setNewProduct({ ...newProduct, selling_price: e.target.value })}
                  style={{ width: '100%', padding: '10px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}
                />
              </div>

              <div style={{ gridColumn: 'span 2', marginTop: '10px' }}>
                <button
                  type="submit"
                  style={{
                    width: '100%',
                    padding: '12px',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--accent-primary)',
                    color: '#fff',
                    border: 'none',
                    fontWeight: '600',
                    cursor: 'pointer'
                  }}
                >
                  Save Product & Create Variants
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
