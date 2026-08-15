import React, { useState, useEffect } from 'react';
import client from '../../api/client';
import { useShop } from '../../context/ShopContext';
import ProductImage from '../../components/common/ProductImage';
import { Shirt, Plus, Search, Layers, Tag, X, Edit, Eye, Check, Upload, Trash2, Image as ImageIcon } from 'lucide-react';

export const ProductsPage = () => {
  const { shopSettings, showToast } = useShop();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [sizes, setSizes] = useState([]);
  const [colors, setColors] = useState([]);
  const [loading, setLoading] = useState(true);

  // New/Edit Product Modal
  const [showModal, setShowModal] = useState(false);
  const [editingProductId, setEditingProductId] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [removeExistingImage, setRemoveExistingImage] = useState(false);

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

  // Selected Product for Variant Matrix View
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

  const resetForm = () => {
    setNewProduct({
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
    setImageFile(null);
    setImagePreview(null);
    setRemoveExistingImage(false);
    setEditingProductId(null);
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate size max 5MB
    if (file.size > 5 * 1024 * 1024) {
      showToast('Image size exceeds 5MB limit', 'error');
      return;
    }

    // Validate format
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml', 'image/gif'];
    if (!allowed.includes(file.type)) {
      showToast('Invalid image format. Use JPG, PNG, WEBP, or SVG.', 'error');
      return;
    }

    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    setRemoveExistingImage(false);
  };

  const handleRemoveImage = () => {
    setImageFile(null);
    setImagePreview(null);
    setRemoveExistingImage(true);
  };

  const handleOpenEdit = (prod) => {
    setEditingProductId(prod.id);
    setNewProduct({
      name: prod.name || '',
      sku: prod.sku || '',
      barcode: prod.barcode || '',
      category: prod.category || '',
      brand: prod.brand || '',
      mrp: prod.mrp || '',
      purchase_price: prod.purchase_price || '',
      selling_price: prod.selling_price || '',
      gst_percent: prod.gst_percent || '5.00',
      min_stock_level: prod.min_stock_level || '5'
    });
    setImageFile(null);
    setImagePreview(prod.image_url || prod.image || null);
    setRemoveExistingImage(false);
    setShowModal(true);
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    try {
      const formData = new FormData();
      formData.append('name', newProduct.name);
      formData.append('sku', newProduct.sku);
      if (newProduct.barcode) formData.append('barcode', newProduct.barcode);
      if (newProduct.category) formData.append('category', newProduct.category);
      if (newProduct.brand) formData.append('brand', newProduct.brand);
      formData.append('mrp', parseFloat(newProduct.mrp || 0));
      formData.append('purchase_price', parseFloat(newProduct.purchase_price || 0));
      formData.append('selling_price', parseFloat(newProduct.selling_price || 0));
      formData.append('gst_percent', parseFloat(newProduct.gst_percent || 5));
      formData.append('min_stock_level', parseInt(newProduct.min_stock_level || 5));

      if (imageFile) {
        formData.append('image', imageFile);
      } else if (removeExistingImage) {
        formData.append('image', '');
      }

      let res;
      if (editingProductId) {
        res = await client.put(`/catalog/products/${editingProductId}/`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        setProducts(products.map(p => (p.id === editingProductId ? res.data : p)));
        showToast('Product updated successfully!', 'success');
      } else {
        res = await client.post('/catalog/products/', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        setProducts([res.data, ...products]);
        showToast('Product created successfully!', 'success');
      }

      setShowModal(false);
      resetForm();
    } catch (err) {
      console.error('Save product failed:', err);
      const msg = err.response?.data?.image?.[0] || err.response?.data?.detail || 'Failed to save product';
      showToast(msg, 'error');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text-primary)' }}>Products Catalog & Variants</h1>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Manage clothing items, images, sizes, colors, and SKUs</p>
        </div>

        <button
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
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
              <th style={{ padding: '12px', width: '60px' }}>Image</th>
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
                <td style={{ padding: '10px' }}>
                  <ProductImage
                    src={p.image_url || p.image}
                    alt={p.name}
                    width="44px"
                    height="44px"
                    borderRadius="var(--radius-md)"
                  />
                </td>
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
                <td style={{ padding: '14px', display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <button
                    onClick={() => handleOpenEdit(p)}
                    style={{ padding: '6px 10px', borderRadius: 'var(--radius-md)', background: 'var(--bg-tertiary)', border: 'none', color: 'var(--text-primary)', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '12px' }}
                    title="Edit Product & Image"
                  >
                    <Edit size={14} /> Edit
                  </button>
                  <button
                    onClick={() => setViewProduct(p)}
                    style={{ padding: '6px 10px', borderRadius: 'var(--radius-md)', background: 'var(--bg-tertiary)', border: 'none', color: 'var(--text-primary)', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '12px' }}
                    title="View Variants"
                  >
                    <Eye size={14} /> Matrix
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal: View Variants Matrix */}
      {viewProduct && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div className="glass-panel" style={{ width: '650px', maxWidth: '100%', padding: '24px', borderRadius: 'var(--radius-lg)', background: 'var(--bg-card)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <ProductImage src={viewProduct.image_url || viewProduct.image} alt={viewProduct.name} width="56px" height="56px" />
                <div>
                  <h3 style={{ fontSize: '18px', fontWeight: '700', margin: 0 }}>{viewProduct.name}</h3>
                  <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: 0 }}>SKU: {viewProduct.sku} | Category: {viewProduct.category_name}</p>
                </div>
              </div>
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

      {/* Modal: Create/Edit Product with Image Upload */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div className="glass-panel" style={{ width: '560px', maxWidth: '100%', maxHeight: '90vh', overflowY: 'auto', padding: '24px', borderRadius: 'var(--radius-lg)', background: 'var(--bg-card)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: '700' }}>
                {editingProductId ? 'Edit Product Details' : 'Add New Men\'s Apparel Item'}
              </h3>
              <button onClick={() => { setShowModal(false); resetForm(); }} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
              {/* Product Image File Input Section */}
              <div style={{ gridColumn: 'span 2', display: 'flex', alignItems: 'center', gap: '16px', background: 'var(--bg-primary)', padding: '12px', borderRadius: 'var(--radius-md)', border: '1px dashed var(--border-color)' }}>
                <ProductImage src={imagePreview} alt="Preview" width="70px" height="70px" />
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '12px', fontWeight: '600', display: 'block', marginBottom: '6px', color: 'var(--text-secondary)' }}>
                    Product Image (Max 5MB, JPG/PNG/WEBP)
                  </label>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <label
                      style={{
                        padding: '6px 12px',
                        borderRadius: 'var(--radius-md)',
                        background: 'var(--accent-primary)',
                        color: '#fff',
                        fontSize: '12px',
                        fontWeight: '600',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px'
                      }}
                    >
                      <Upload size={14} /> Upload Image
                      <input type="file" accept="image/*" onChange={handleImageChange} style={{ display: 'none' }} />
                    </label>
                    {imagePreview && (
                      <button
                        type="button"
                        onClick={handleRemoveImage}
                        style={{
                          padding: '6px 10px',
                          borderRadius: 'var(--radius-md)',
                          background: 'rgba(239, 68, 68, 0.15)',
                          color: 'var(--accent-rose)',
                          border: 'none',
                          fontSize: '12px',
                          fontWeight: '600',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}
                      >
                        <Trash2 size={14} /> Remove Image
                      </button>
                    )}
                  </div>
                </div>
              </div>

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
                  {editingProductId ? 'Update Product & Save Changes' : 'Save Product & Create Variants'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductsPage;
