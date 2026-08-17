import React, { useState, useEffect } from 'react';
import client from '../../api/client';
import { useShop } from '../../context/ShopContext';
import ProductImage from '../../components/common/ProductImage';
import { Shirt, Plus, Search, Layers, Tag, X, Edit, Eye, Check, Upload, Trash2, Image as ImageIcon, Save, RefreshCw } from 'lucide-react';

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

  // Category & Subcategory Creation Modal
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [newCatData, setNewCatData] = useState({ name: '', parent: '' });
  const [categoryImageFile, setCategoryImageFile] = useState(null);
  const [categoryImagePreview, setCategoryImagePreview] = useState(null);

  // Initial Variant Generation selections for new product
  const [selectedSizeIds, setSelectedSizeIds] = useState([]);
  const [selectedColorIds, setSelectedColorIds] = useState([]);
  const [initialVariantStock, setInitialVariantStock] = useState('10');

  // Selected Product for Variant Matrix View & Edit
  const [viewProduct, setViewProduct] = useState(null);
  const [variantEdits, setVariantEdits] = useState({});
  const [newVariantData, setNewVariantData] = useState({
    size_id: '',
    color_id: '',
    stock_quantity: '10',
    selling_price: '',
    barcode: '',
    sku: ''
  });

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
    setSelectedSizeIds([]);
    setSelectedColorIds([]);
    setInitialVariantStock('10');
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      showToast('Image size exceeds 5MB limit', 'error');
      return;
    }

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
      formData.append('is_active', 'true');

      if (imageFile) {
        formData.append('image', imageFile);
      } else if (removeExistingImage) {
        formData.append('image', '');
      }

      let res;
      if (editingProductId) {
        res = await client.patch(`/catalog/products/${editingProductId}/`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        showToast('Product updated successfully!', 'success');
      } else {
        res = await client.post('/catalog/products/', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });

        // Auto generate variants
        const varMatrix = [];
        if (selectedSizeIds.length > 0 && selectedColorIds.length > 0) {
          for (const sId of selectedSizeIds) {
            for (const cId of selectedColorIds) {
              varMatrix.push({
                size_id: sId,
                color_id: cId,
                stock_quantity: parseInt(initialVariantStock || 10),
                selling_price: parseFloat(newProduct.selling_price || 0),
                purchase_price: parseFloat(newProduct.purchase_price || 0)
              });
            }
          }
        } else if (sizes.length > 0 && colors.length > 0) {
          varMatrix.push({
            size_id: sizes[0].id,
            color_id: colors[0].id,
            stock_quantity: parseInt(initialVariantStock || 10),
            selling_price: parseFloat(newProduct.selling_price || 0),
            purchase_price: parseFloat(newProduct.purchase_price || 0)
          });
        }

        if (varMatrix.length > 0) {
          await client.post(`/catalog/products/${res.data.id}/create_variants/`, { variants: varMatrix });
        }

        showToast('Product created with initial variants!', 'success');
      }

      fetchProductsData();
      setShowModal(false);
      resetForm();
    } catch (err) {
      console.error('Save product failed:', err);
      const msg = err.response?.data?.image?.[0] || err.response?.data?.detail || 'Failed to save product';
      showToast(msg, 'error');
    }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    if (!newCatData.name.trim()) return;
    try {
      const formData = new FormData();
      formData.append('name', newCatData.name.trim());
      if (newCatData.parent) formData.append('parent', newCatData.parent);
      if (categoryImageFile) formData.append('image', categoryImageFile);

      const res = await client.post('/catalog/categories/', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      showToast(`Category "${res.data.name}" created!`, 'success');
      setNewCatData({ name: '', parent: '' });
      setCategoryImageFile(null);
      setCategoryImagePreview(null);
      fetchProductsData();
      setShowCategoryModal(false);
    } catch (err) {
      console.error('Failed to create category:', err);
      const msg = err.response?.data?.name?.[0] || err.response?.data?.image?.[0] || err.response?.data?.detail || 'Failed to create category';
      showToast(msg, 'error');
    }
  };

  // Variant Matrix inline editing
  const handleVariantChange = (vId, field, value) => {
    setVariantEdits(prev => ({
      ...prev,
      [vId]: {
        ...prev[vId],
        [field]: value
      }
    }));
  };

  const handleSaveVariantRow = async (v) => {
    const edits = variantEdits[v.id] || {};
    try {
      const payload = {
        stock_quantity: parseInt(edits.stock_quantity !== undefined ? edits.stock_quantity : v.stock_quantity),
        selling_price: parseFloat(edits.selling_price !== undefined ? edits.selling_price : v.selling_price),
        barcode: edits.barcode !== undefined ? edits.barcode : v.barcode,
        sku: edits.sku !== undefined ? edits.sku : v.sku
      };

      await client.patch(`/catalog/variants/${v.id}/`, payload);
      showToast(`Updated variant ${v.size_name}/${v.color_name}`, 'success');

      // Refresh viewProduct
      const updatedProductRes = await client.get(`/catalog/products/${viewProduct.id}/`);
      setViewProduct(updatedProductRes.data);
      fetchProductsData();
    } catch (err) {
      console.error('Failed to update variant:', err);
      showToast('Error updating variant', 'error');
    }
  };

  const handleDeleteVariant = async (vId) => {
    if (!window.confirm('Delete this variant?')) return;
    try {
      await client.delete(`/catalog/variants/${vId}/`);
      showToast('Variant deleted', 'success');
      const updatedProductRes = await client.get(`/catalog/products/${viewProduct.id}/`);
      setViewProduct(updatedProductRes.data);
      fetchProductsData();
    } catch (err) {
      showToast('Failed to delete variant', 'error');
    }
  };

  const handleAddSingleVariant = async (e) => {
    e.preventDefault();
    if (!newVariantData.size_id || !newVariantData.color_id) {
      showToast('Select size and color', 'error');
      return;
    }
    try {
      const sizeObj = sizes.find(s => s.id === parseInt(newVariantData.size_id));
      const colorObj = colors.find(c => c.id === parseInt(newVariantData.color_id));
      const sName = sizeObj ? sizeObj.name : newVariantData.size_id;
      const cName = colorObj ? colorObj.name : newVariantData.color_id;

      const defaultSku = `${viewProduct.sku}-${sName}-${cName}`.toUpperCase();
      const defaultBarcode = `${viewProduct.barcode || viewProduct.sku}-${sName}-${cName}`.toUpperCase();

      const payload = {
        product: viewProduct.id,
        size: parseInt(newVariantData.size_id),
        color: parseInt(newVariantData.color_id),
        stock_quantity: parseInt(newVariantData.stock_quantity || 0),
        selling_price: parseFloat(newVariantData.selling_price || viewProduct.selling_price),
        purchase_price: parseFloat(viewProduct.purchase_price || 0),
        sku: newVariantData.sku || defaultSku,
        barcode: newVariantData.barcode || defaultBarcode
      };

      await client.post('/catalog/variants/', payload);
      showToast('New variant added successfully!', 'success');
      setNewVariantData({ size_id: '', color_id: '', stock_quantity: '10', selling_price: '', barcode: '', sku: '' });
      const updatedProductRes = await client.get(`/catalog/products/${viewProduct.id}/`);
      setViewProduct(updatedProductRes.data);
      fetchProductsData();
    } catch (err) {
      console.error('Failed to add variant:', err);
      const msg = err.response?.data?.non_field_errors?.[0] || err.response?.data?.detail || 'Failed to add variant (size/color combination may already exist)';
      showToast(msg, 'error');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text-primary)' }}>Products Catalog & Variant Manager</h1>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Manage clothing items, sizes, colors, barcodes, and live POS stock levels</p>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            onClick={() => setShowCategoryModal(true)}
            style={{
              padding: '12px 16px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--bg-card)',
              color: 'var(--accent-primary)',
              border: '1px solid var(--border-color)',
              fontWeight: '600',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <Tag size={18} /> + Add Category
          </button>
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
              <th style={{ padding: '12px' }}>Total Stock</th>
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
                    title="Edit Product Details"
                  >
                    <Edit size={14} /> Edit
                  </button>
                  <button
                    onClick={() => {
                      setViewProduct(p);
                      setVariantEdits({});
                    }}
                    style={{ padding: '6px 10px', borderRadius: 'var(--radius-md)', background: 'var(--accent-indigo)', border: 'none', color: '#fff', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '12px', fontWeight: '600' }}
                    title="Manage Variants & Stock"
                  >
                    <Layers size={14} /> Variants Matrix
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal: Add/Manage Category & Subcategory */}
      {showCategoryModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div className="glass-panel" style={{ width: '460px', maxWidth: '100%', padding: '24px', borderRadius: 'var(--radius-lg)', background: 'var(--bg-card)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: '700' }}>Manage Categories & Subcategories</h3>
              <button onClick={() => setShowCategoryModal(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateCategory} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-secondary)' }}>Category / Subcategory Name</label>
                <input
                  type="text"
                  required
                  value={newCatData.name}
                  onChange={(e) => setNewCatData({ ...newCatData, name: e.target.value })}
                  placeholder="e.g. Innerwear, Vests, Briefs, Formal Wear"
                  style={{ width: '100%', padding: '10px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-secondary)' }}>Parent Category (Select if creating an inner subcategory)</label>
                <select
                  value={newCatData.parent}
                  onChange={(e) => setNewCatData({ ...newCatData, parent: e.target.value })}
                  style={{ width: '100%', padding: '10px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}
                >
                  <option value="">None (Top-Level Main Category)</option>
                  {categories.filter(c => !c.parent).map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>Category Icon / Image</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  {categoryImagePreview && (
                    <img
                      src={categoryImagePreview}
                      alt="Category Preview"
                      style={{ width: '44px', height: '44px', objectFit: 'cover', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}
                    />
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files[0];
                      if (file) {
                        setCategoryImageFile(file);
                        setCategoryImagePreview(URL.createObjectURL(file));
                      }
                    }}
                    style={{ fontSize: '12px', color: 'var(--text-secondary)' }}
                  />
                </div>
              </div>

              <button type="submit" style={{ padding: '12px', borderRadius: 'var(--radius-md)', background: 'var(--accent-primary)', color: '#fff', border: 'none', fontWeight: '600', cursor: 'pointer' }}>
                + Create Category
              </button>
            </form>

            <div style={{ marginTop: '20px', paddingTop: '14px', borderTop: '1px solid var(--border-color)' }}>
              <h4 style={{ fontSize: '13px', fontWeight: '700', marginBottom: '8px' }}>Existing Categories ({categories.length}):</h4>
              <div style={{ maxHeight: '160px', overflowY: 'auto', display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {categories.map(c => (
                  <span key={c.id} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 10px', borderRadius: 'var(--radius-full)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', fontSize: '12px', fontWeight: '600', color: 'var(--text-primary)' }}>
                    <ProductImage src={c.image_url || c.image} size="20px" aspectRatio="1/1" borderRadius="50%" fallbackIcon={Tag} iconSize={12} />
                    {c.parent_name ? `${c.parent_name} › ${c.name}` : c.name}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Interactive Variant Matrix Manager */}
      {viewProduct && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div className="glass-panel" style={{ width: '820px', maxWidth: '100%', maxHeight: '90vh', overflowY: 'auto', padding: '24px', borderRadius: 'var(--radius-lg)', background: 'var(--bg-card)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <ProductImage src={viewProduct.image_url || viewProduct.image} alt={viewProduct.name} width="56px" height="56px" />
                <div>
                  <h3 style={{ fontSize: '18px', fontWeight: '700', margin: 0 }}>{viewProduct.name}</h3>
                  <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: 0 }}>
                    SKU: {viewProduct.sku} | Category: {viewProduct.category_name} | Total Stock: <strong>{viewProduct.total_stock}</strong>
                  </p>
                </div>
              </div>
              <button onClick={() => setViewProduct(null)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <h4 style={{ fontSize: '14px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '10px' }}>
              Active Variants & Live Stock Editing
            </h4>

            {/* Variants Table with Editable Inputs */}
            <div style={{ overflowX: 'auto', marginBottom: '20px' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
                    <th style={{ padding: '8px' }}>Size</th>
                    <th style={{ padding: '8px' }}>Color</th>
                    <th style={{ padding: '8px' }}>Stock Qty</th>
                    <th style={{ padding: '8px' }}>Selling Price</th>
                    <th style={{ padding: '8px' }}>Barcode</th>
                    <th style={{ padding: '8px', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {viewProduct.variants?.length === 0 ? (
                    <tr>
                      <td colSpan="6" style={{ padding: '16px', textAlign: 'center', color: 'var(--text-muted)' }}>
                        No variants available yet. Add one below!
                      </td>
                    </tr>
                  ) : (
                    viewProduct.variants?.map((v) => {
                      const edits = variantEdits[v.id] || {};
                      const stockVal = edits.stock_quantity !== undefined ? edits.stock_quantity : v.stock_quantity;
                      const priceVal = edits.selling_price !== undefined ? edits.selling_price : v.selling_price;
                      const barcodeVal = edits.barcode !== undefined ? edits.barcode : v.barcode;

                      return (
                        <tr key={v.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                          <td style={{ padding: '8px', fontWeight: '600' }}>{v.size_name}</td>
                          <td style={{ padding: '8px' }}>{v.color_name}</td>
                          <td style={{ padding: '8px' }}>
                            <input
                              type="number"
                              value={stockVal}
                              onChange={(e) => handleVariantChange(v.id, 'stock_quantity', e.target.value)}
                              style={{ width: '70px', padding: '4px 6px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', fontSize: '12px', fontWeight: '700' }}
                            />
                          </td>
                          <td style={{ padding: '8px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{shopSettings.currency_symbol}</span>
                              <input
                                type="number"
                                step="0.01"
                                value={priceVal}
                                onChange={(e) => handleVariantChange(v.id, 'selling_price', e.target.value)}
                                style={{ width: '85px', padding: '4px 6px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', fontSize: '12px', fontWeight: '700' }}
                              />
                            </div>
                          </td>
                          <td style={{ padding: '8px' }}>
                            <input
                              type="text"
                              value={barcodeVal}
                              onChange={(e) => handleVariantChange(v.id, 'barcode', e.target.value)}
                              style={{ width: '130px', padding: '4px 6px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', fontSize: '11px', fontFamily: 'var(--font-mono)' }}
                            />
                          </td>
                          <td style={{ padding: '8px', textAlign: 'right' }}>
                            <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                              <button
                                onClick={() => handleSaveVariantRow(v)}
                                style={{ padding: '5px 8px', borderRadius: 'var(--radius-sm)', background: 'var(--accent-emerald)', color: '#fff', border: 'none', cursor: 'pointer', fontSize: '11px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '4px' }}
                                title="Save changes to this variant"
                              >
                                <Save size={12} /> Save
                              </button>
                              <button
                                onClick={() => handleDeleteVariant(v.id)}
                                style={{ padding: '5px 8px', borderRadius: 'var(--radius-sm)', background: 'rgba(239, 68, 68, 0.15)', color: 'var(--accent-rose)', border: 'none', cursor: 'pointer', fontSize: '11px', fontWeight: '600' }}
                                title="Delete variant"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Quick Add Variant Form */}
            <div style={{ background: 'var(--bg-primary)', padding: '16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
              <h5 style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-primary)', margin: '0 0 10px 0' }}>
                + Add New Variant for this Product
              </h5>
              <form onSubmit={handleAddSingleVariant} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr 1fr auto', gap: '8px', alignItems: 'end' }}>
                <div>
                  <label style={{ fontSize: '11px', fontWeight: '600', color: 'var(--text-muted)' }}>Size</label>
                  <select
                    required
                    value={newVariantData.size_id}
                    onChange={(e) => setNewVariantData({ ...newVariantData, size_id: e.target.value })}
                    style={{ width: '100%', padding: '6px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-card)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', fontSize: '12px' }}
                  >
                    <option value="">Select Size</option>
                    {sizes.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '11px', fontWeight: '600', color: 'var(--text-muted)' }}>Color</label>
                  <select
                    required
                    value={newVariantData.color_id}
                    onChange={(e) => setNewVariantData({ ...newVariantData, color_id: e.target.value })}
                    style={{ width: '100%', padding: '6px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-card)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', fontSize: '12px' }}
                  >
                    <option value="">Select Color</option>
                    {colors.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '11px', fontWeight: '600', color: 'var(--text-muted)' }}>Stock Qty</label>
                  <input
                    type="number"
                    required
                    value={newVariantData.stock_quantity}
                    onChange={(e) => setNewVariantData({ ...newVariantData, stock_quantity: e.target.value })}
                    style={{ width: '100%', padding: '6px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-card)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', fontSize: '12px' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '11px', fontWeight: '600', color: 'var(--text-muted)' }}>Selling Price</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder={viewProduct.selling_price}
                    value={newVariantData.selling_price}
                    onChange={(e) => setNewVariantData({ ...newVariantData, selling_price: e.target.value })}
                    style={{ width: '100%', padding: '6px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-card)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', fontSize: '12px' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '11px', fontWeight: '600', color: 'var(--text-muted)' }}>Barcode (Opt)</label>
                  <input
                    type="text"
                    placeholder="Auto-generated if empty"
                    value={newVariantData.barcode}
                    onChange={(e) => setNewVariantData({ ...newVariantData, barcode: e.target.value })}
                    style={{ width: '100%', padding: '6px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-card)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', fontSize: '11px' }}
                  />
                </div>

                <button
                  type="submit"
                  style={{ padding: '7px 12px', borderRadius: 'var(--radius-sm)', background: 'var(--accent-primary)', color: '#fff', border: 'none', fontWeight: '600', fontSize: '12px', cursor: 'pointer', whiteSpace: 'nowrap' }}
                >
                  + Add Variant
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Create/Edit Product with Image Upload & Initial Variant Setup */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div className="glass-panel" style={{ width: '600px', maxWidth: '100%', maxHeight: '90vh', overflowY: 'auto', padding: '24px', borderRadius: 'var(--radius-lg)', background: 'var(--bg-card)' }}>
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
                <label style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-secondary)' }}>Category / Inner Category</label>
                <select
                  required
                  value={newProduct.category}
                  onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value })}
                  style={{ width: '100%', padding: '10px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}
                >
                  <option value="">Select Category</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.parent_name ? `${c.parent_name} › ${c.name}` : c.name}
                    </option>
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

              {/* Initial Variant Matrix Setup for New Products */}
              {!editingProductId && (
                <div style={{ gridColumn: 'span 2', background: 'var(--bg-primary)', padding: '14px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                  <h4 style={{ fontSize: '13px', fontWeight: '700', margin: '0 0 8px 0', color: 'var(--text-primary)' }}>
                    Initial Variant Matrix Setup (Optional)
                  </h4>
                  <p style={{ fontSize: '11px', color: 'var(--text-muted)', margin: '0 0 10px 0' }}>
                    Select sizes & colors to auto-generate initial variants with stock:
                  </p>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <div>
                      <span style={{ fontSize: '11px', fontWeight: '600', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>Sizes:</span>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                        {sizes.map(s => (
                          <label key={s.id} style={{ fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px', background: 'var(--bg-card)', padding: '4px 8px', borderRadius: 'var(--radius-sm)', cursor: 'pointer', border: '1px solid var(--border-color)' }}>
                            <input
                              type="checkbox"
                              checked={selectedSizeIds.includes(s.id)}
                              onChange={(e) => {
                                if (e.target.checked) setSelectedSizeIds([...selectedSizeIds, s.id]);
                                else setSelectedSizeIds(selectedSizeIds.filter(id => id !== s.id));
                              }}
                            />
                            {s.name}
                          </label>
                        ))}
                      </div>
                    </div>

                    <div>
                      <span style={{ fontSize: '11px', fontWeight: '600', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>Colors:</span>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                        {colors.map(c => (
                          <label key={c.id} style={{ fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px', background: 'var(--bg-card)', padding: '4px 8px', borderRadius: 'var(--radius-sm)', cursor: 'pointer', border: '1px solid var(--border-color)' }}>
                            <input
                              type="checkbox"
                              checked={selectedColorIds.includes(c.id)}
                              onChange={(e) => {
                                if (e.target.checked) setSelectedColorIds([...selectedColorIds, c.id]);
                                else setSelectedColorIds(selectedColorIds.filter(id => id !== c.id));
                              }}
                            />
                            {c.name}
                          </label>
                        ))}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '11px', fontWeight: '600', color: 'var(--text-secondary)' }}>Initial Stock Per Variant:</span>
                      <input
                        type="number"
                        value={initialVariantStock}
                        onChange={(e) => setInitialVariantStock(e.target.value)}
                        style={{ width: '70px', padding: '4px 8px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-card)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', fontSize: '12px' }}
                      />
                    </div>
                  </div>
                </div>
              )}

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
                  {editingProductId ? 'Update Product & Save Changes' : 'Save Product & Generate Variants'}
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
