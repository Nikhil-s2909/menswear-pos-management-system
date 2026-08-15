import React, { useState, useEffect, useRef } from 'react';
import client from '../../api/client';
import { useShop } from '../../context/ShopContext';
import { useAuth } from '../../context/AuthContext';
import {
  Search,
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  CreditCard,
  QrCode,
  DollarSign,
  UserPlus,
  Printer,
  Check,
  X,
  Sparkles,
  Barcode
} from 'lucide-react';

export const POSPage = () => {
  const { shopSettings, showToast } = useShop();
  const { user } = useAuth();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);

  // Variant Modal
  const [selectedProductForVariant, setSelectedProductForVariant] = useState(null);

  // Customer State
  const [customers, setCustomers] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [newCustomer, setNewCustomer] = useState({ name: '', phone: '', address: '' });

  // Cart State
  const [cart, setCart] = useState([]);
  const [billDiscount, setBillDiscount] = useState(0);

  // Checkout Payment Modal
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [paidAmount, setPaidAmount] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Completed Receipt Modal for Printing
  const [completedSale, setCompletedSale] = useState(null);

  const searchInputRef = useRef(null);

  useEffect(() => {
    fetchInitialData();
  }, []);

  // Keyboard Shortcuts Listener (F2: Search, F4: Customer, F8: Payment, Esc: Close)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'F2') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'F4') {
        e.preventDefault();
        setShowCustomerModal(true);
      } else if (e.key === 'F8') {
        e.preventDefault();
        if (cart.length > 0) setShowPaymentModal(true);
      } else if (e.key === 'Escape') {
        setSelectedProductForVariant(null);
        setShowCustomerModal(false);
        setShowPaymentModal(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [cart]);

  const fetchInitialData = async () => {
    setLoading(true);
    try {
      const [prodRes, catRes, custRes] = await Promise.all([
        client.get('/catalog/products/pos_search/'),
        client.get('/catalog/categories/'),
        client.get('/crm/customers/')
      ]);
      setProducts(prodRes.data);
      setCategories(catRes.data);
      setCustomers(custRes.data);
    } catch (err) {
      console.error('Failed to load POS data:', err);
      showToast('Error loading product catalog', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (query) => {
    setSearchQuery(query);
    try {
      const res = await client.get(`/catalog/products/pos_search/?q=${encodeURIComponent(query)}`);
      setProducts(res.data);
    } catch (err) {
      console.error('Search failed:', err);
    }
  };

  const handleBarcodeSubmit = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    try {
      const res = await client.get(`/catalog/products/scan_barcode/?code=${encodeURIComponent(searchQuery.trim())}`);
      if (res.data.type === 'variant') {
        addToCart(res.data.variant, res.data.product);
        setSearchQuery('');
        showToast(`Added ${res.data.product.name} (${res.data.variant.size_name}/${res.data.variant.color_name})`, 'success');
      } else if (res.data.type === 'product') {
        setSelectedProductForVariant(res.data.product);
        setSearchQuery('');
      }
    } catch (err) {
      // Fallback to normal search filter
    }
  };

  const handleSelectProduct = (product) => {
    if (!product.variants || product.variants.length === 0) {
      showToast('Product has no available variants', 'error');
      return;
    }
    if (product.variants.length === 1) {
      addToCart(product.variants[0], product);
    } else {
      setSelectedProductForVariant(product);
    }
  };

  const addToCart = (variant, product) => {
    if (variant.stock_quantity <= 0) {
      showToast(`Out of stock for ${variant.size_name}/${variant.color_name}`, 'error');
      return;
    }

    setCart((prev) => {
      const existing = prev.find((item) => item.variant_id === variant.id);
      if (existing) {
        if (existing.quantity >= variant.stock_quantity) {
          showToast(`Cannot add more. Max stock available: ${variant.stock_quantity}`, 'error');
          return prev;
        }
        return prev.map((item) =>
          item.variant_id === variant.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      } else {
        return [
          ...prev,
          {
            variant_id: variant.id,
            product_name: product.name,
            size_name: variant.size_name,
            color_name: variant.color_name,
            sku: variant.sku,
            selling_price: parseFloat(variant.selling_price || product.selling_price),
            gst_percent: parseFloat(product.gst_percent || 5.0),
            quantity: 1,
            discount_amount: 0,
            stock_quantity: variant.stock_quantity
          }
        ];
      }
    });
    setSelectedProductForVariant(null);
  };

  const updateCartQty = (variant_id, delta) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.variant_id === variant_id) {
            const newQty = item.quantity + delta;
            if (newQty > item.stock_quantity) {
              showToast(`Max stock quantity is ${item.stock_quantity}`, 'error');
              return item;
            }
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean)
    );
  };

  const removeFromCart = (variant_id) => {
    setCart((prev) => prev.filter((item) => item.variant_id !== variant_id));
  };

  const handleCreateCustomer = async (e) => {
    e.preventDefault();
    try {
      const res = await client.post('/crm/customers/', newCustomer);
      setCustomers((prev) => [res.data, ...prev]);
      setSelectedCustomer(res.data);
      setShowCustomerModal(false);
      setNewCustomer({ name: '', phone: '', address: '' });
      showToast('Customer created successfully', 'success');
    } catch (err) {
      showToast('Failed to create customer', 'error');
    }
  };

  // Financial Computations
  const subtotal = cart.reduce((sum, item) => sum + item.selling_price * item.quantity - item.discount_amount, 0);
  const taxTotal = cart.reduce((sum, item) => {
    const itemSub = item.selling_price * item.quantity - item.discount_amount;
    return sum + (itemSub * item.gst_percent) / 100;
  }, 0);
  const grandTotal = Math.max(0, subtotal + taxTotal - parseFloat(billDiscount || 0));

  const handleCheckoutSubmit = async () => {
    if (cart.length === 0) return;
    setSubmitting(true);

    try {
      const payload = {
        cart_items: cart.map((item) => ({
          variant_id: item.variant_id,
          quantity: item.quantity,
          selling_price: item.selling_price,
          discount_amount: item.discount_amount
        })),
        payment_methods: [
          {
            method: paymentMethod,
            amount: grandTotal
          }
        ],
        customer_id: selectedCustomer?.id || null,
        discount_amount: parseFloat(billDiscount || 0)
      };

      const res = await client.post('/pos/sales/checkout/', payload);
      setCompletedSale(res.data);
      showToast(`Sale confirmed! Invoice #${res.data.invoice_number}`, 'success');
      
      // Reset state
      setCart([]);
      setBillDiscount(0);
      setSelectedCustomer(null);
      setShowPaymentModal(false);
      
      // Trigger receipt print dialog automatically
      setTimeout(() => {
        window.print();
      }, 500);
    } catch (err) {
      console.error('Checkout failed:', err);
      showToast(err.response?.data?.error || 'Checkout failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredProducts = products.filter((p) => {
    if (selectedCategory === 'ALL') return true;
    return p.category_name === selectedCategory;
  });

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 420px', gap: '20px', height: 'calc(100vh - 112px)' }}>
      {/* Left Panel: Catalog Search & Product Cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', overflow: 'hidden' }}>
        {/* Search Bar & Barcode scanner listener */}
        <form onSubmit={handleBarcodeSubmit} style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search size={18} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Search product, SKU, or Scan Barcode (F2)..."
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              style={{
                width: '100%',
                padding: '12px 14px 12px 42px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-primary)',
                fontSize: '14px',
                outline: 'none'
              }}
            />
          </div>
          <button
            type="submit"
            style={{
              padding: '12px 16px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--accent-indigo)',
              color: '#ffffff',
              border: 'none',
              fontWeight: '600',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <Barcode size={18} /> Scan
          </button>
        </form>

        {/* Category Pills */}
        <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px' }}>
          <button
            onClick={() => setSelectedCategory('ALL')}
            style={{
              padding: '6px 14px',
              borderRadius: 'var(--radius-full)',
              background: selectedCategory === 'ALL' ? 'var(--accent-primary)' : 'var(--bg-card)',
              color: selectedCategory === 'ALL' ? '#ffffff' : 'var(--text-secondary)',
              border: '1px solid var(--border-color)',
              fontSize: '13px',
              fontWeight: '600',
              cursor: 'pointer',
              whiteSpace: 'nowrap'
            }}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.name)}
              style={{
                padding: '6px 14px',
                borderRadius: 'var(--radius-full)',
                background: selectedCategory === cat.name ? 'var(--accent-primary)' : 'var(--bg-card)',
                color: selectedCategory === cat.name ? '#ffffff' : 'var(--text-secondary)',
                border: '1px solid var(--border-color)',
                fontSize: '13px',
                fontWeight: '600',
                cursor: 'pointer',
                whiteSpace: 'nowrap'
              }}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Products Grid */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
            gap: '14px',
            paddingRight: '4px'
          }}
        >
          {filteredProducts.map((prod) => (
            <div
              key={prod.id}
              onClick={() => handleSelectProduct(prod)}
              className="glass-panel"
              style={{
                padding: '14px',
                borderRadius: 'var(--radius-md)',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                transition: 'transform 0.15s ease, border-color 0.15s ease',
                border: '1px solid var(--border-color)'
              }}
              onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'var(--accent-primary)')}
              onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--border-color)')}
            >
              <div>
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: '600',
                    color: 'var(--accent-emerald)',
                    background: 'rgba(16, 185, 129, 0.12)',
                    padding: '2px 8px',
                    borderRadius: 'var(--radius-full)',
                    display: 'inline-block',
                    marginBottom: '6px'
                  }}
                >
                  {prod.category_name}
                </span>
                <h4 style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text-primary)', marginBottom: '4px', lineHeight: '1.3' }}>
                  {prod.name}
                </h4>
                <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>SKU: {prod.sku}</p>
              </div>

              <div style={{ marginTop: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '15px', fontWeight: '700', color: 'var(--text-primary)' }}>
                  {shopSettings.currency_symbol} {parseFloat(prod.selling_price).toFixed(2)}
                </span>
                <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                  Stock: <strong>{prod.total_stock}</strong>
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right Panel: Cart & Checkout Summary */}
      <div
        className="glass-panel"
        style={{
          display: 'flex',
          flexDirection: 'column',
          borderRadius: 'var(--radius-lg)',
          padding: '18px',
          border: '1px solid var(--border-color)',
          background: 'var(--bg-card)'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', paddingBottom: '12px', borderBottom: '1px solid var(--border-color)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ShoppingCart size={20} color="var(--accent-primary)" />
            <h3 style={{ fontSize: '16px', fontWeight: '700' }}>Billing Cart</h3>
          </div>
          <button
            onClick={() => setCart([])}
            style={{ background: 'none', border: 'none', color: 'var(--accent-rose)', cursor: 'pointer', fontSize: '12px', fontWeight: '600' }}
          >
            Clear Cart
          </button>
        </div>

        {/* Customer Selector */}
        <div style={{ marginBottom: '12px', display: 'flex', gap: '8px' }}>
          <select
            value={selectedCustomer?.id || ''}
            onChange={(e) => {
              const c = customers.find((cust) => cust.id === parseInt(e.target.value));
              setSelectedCustomer(c || null);
            }}
            style={{
              flex: 1,
              padding: '8px 10px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--bg-primary)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-primary)',
              fontSize: '13px'
            }}
          >
            <option value="">Walk-in Customer</option>
            {customers.map((cust) => (
              <option key={cust.id} value={cust.id}>
                {cust.name} ({cust.phone})
              </option>
            ))}
          </select>
          <button
            onClick={() => setShowCustomerModal(true)}
            title="Add Customer (F4)"
            style={{
              padding: '8px 12px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--accent-indigo)',
              color: '#ffffff',
              border: 'none',
              cursor: 'pointer'
            }}
          >
            <UserPlus size={16} />
          </button>
        </div>

        {/* Cart Item List */}
        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px', paddingRight: '4px' }}>
          {cart.length === 0 ? (
            <div style={{ textAlign: 'center', margin: 'auto', color: 'var(--text-muted)' }}>
              <ShoppingCart size={40} style={{ marginBottom: '8px', opacity: 0.4 }} />
              <p style={{ fontSize: '13px' }}>Cart is empty</p>
              <span style={{ fontSize: '11px' }}>Click items or scan barcodes to add</span>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.variant_id}
                style={{
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-primary)',
                  border: '1px solid var(--border-color)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}
              >
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '13px', fontWeight: '600', color: 'var(--text-primary)' }}>{item.product_name}</div>
                  <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                    Variant: <strong>{item.size_name} / {item.color_name}</strong>
                  </div>
                  <div style={{ fontSize: '12px', fontWeight: '700', color: 'var(--accent-emerald)', marginTop: '2px' }}>
                    {shopSettings.currency_symbol} {item.selling_price.toFixed(2)} x {item.quantity} = {shopSettings.currency_symbol} {(item.selling_price * item.quantity).toFixed(2)}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <button
                    onClick={() => updateCartQty(item.variant_id, -1)}
                    style={{ padding: '4px', borderRadius: '4px', background: 'var(--bg-tertiary)', border: 'none', color: 'var(--text-primary)', cursor: 'pointer' }}
                  >
                    <Minus size={14} />
                  </button>
                  <span style={{ fontSize: '13px', fontWeight: '700', width: '20px', textAlign: 'center' }}>{item.quantity}</span>
                  <button
                    onClick={() => updateCartQty(item.variant_id, 1)}
                    style={{ padding: '4px', borderRadius: '4px', background: 'var(--bg-tertiary)', border: 'none', color: 'var(--text-primary)', cursor: 'pointer' }}
                  >
                    <Plus size={14} />
                  </button>
                  <button
                    onClick={() => removeFromCart(item.variant_id)}
                    style={{ padding: '4px', borderRadius: '4px', background: 'rgba(239, 68, 68, 0.15)', border: 'none', color: 'var(--accent-rose)', cursor: 'pointer' }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Bill Calculation Breakdown */}
        <div style={{ marginTop: '14px', paddingTop: '12px', borderTop: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: 'var(--text-secondary)' }}>
            <span>Subtotal</span>
            <span>{shopSettings.currency_symbol} {subtotal.toFixed(2)}</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: 'var(--text-secondary)' }}>
            <span>GST Tax (Estimated)</span>
            <span>{shopSettings.currency_symbol} {taxTotal.toFixed(2)}</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13px', color: 'var(--text-secondary)' }}>
            <span>Discount ({shopSettings.currency_symbol})</span>
            <input
              type="number"
              min="0"
              value={billDiscount}
              onChange={(e) => setBillDiscount(e.target.value)}
              style={{
                width: '80px',
                padding: '4px 8px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-primary)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-primary)',
                textAlign: 'right',
                fontSize: '13px'
              }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '18px', fontWeight: '800', color: 'var(--text-primary)', marginTop: '8px', paddingTop: '8px', borderTop: '1px dashed var(--border-color)' }}>
            <span>Grand Total</span>
            <span style={{ color: 'var(--accent-emerald)' }}>
              {shopSettings.currency_symbol} {grandTotal.toFixed(2)}
            </span>
          </div>
        </div>

        {/* Pay Button */}
        <button
          onClick={() => setShowPaymentModal(true)}
          disabled={cart.length === 0}
          style={{
            marginTop: '14px',
            width: '100%',
            padding: '14px',
            borderRadius: 'var(--radius-md)',
            background: cart.length === 0 ? 'var(--bg-tertiary)' : 'var(--accent-emerald)',
            color: '#ffffff',
            border: 'none',
            fontWeight: '700',
            fontSize: '16px',
            cursor: cart.length === 0 ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            boxShadow: cart.length === 0 ? 'none' : '0 4px 12px rgba(16, 185, 129, 0.3)'
          }}
        >
          <CreditCard size={20} /> Checkout & Pay (F8)
        </button>
      </div>

      {/* Modal: Variant Selector */}
      {selectedProductForVariant && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="glass-panel" style={{ width: '450px', padding: '24px', borderRadius: 'var(--radius-lg)', background: 'var(--bg-card)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: '700' }}>Select Variant for {selectedProductForVariant.name}</h3>
              <button onClick={() => setSelectedProductForVariant(null)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '350px', overflowY: 'auto' }}>
              {selectedProductForVariant.variants.map((v) => (
                <div
                  key={v.id}
                  onClick={() => addToCart(v, selectedProductForVariant)}
                  style={{
                    padding: '12px 14px',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--bg-primary)',
                    border: '1px solid var(--border-color)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    cursor: v.stock_quantity > 0 ? 'pointer' : 'not-allowed',
                    opacity: v.stock_quantity > 0 ? 1 : 0.5
                  }}
                >
                  <div>
                    <div style={{ fontSize: '14px', fontWeight: '600' }}>
                      Size: <strong>{v.size_name}</strong> | Color: <strong>{v.color_name}</strong>
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>SKU: {v.sku}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '14px', fontWeight: '700', color: 'var(--accent-emerald)' }}>
                      {shopSettings.currency_symbol} {parseFloat(v.selling_price || selectedProductForVariant.selling_price).toFixed(2)}
                    </div>
                    <div style={{ fontSize: '11px', color: v.stock_quantity > 0 ? 'var(--text-secondary)' : 'var(--accent-rose)' }}>
                      {v.stock_quantity > 0 ? `Stock: ${v.stock_quantity}` : 'Out of Stock'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Add Customer */}
      {showCustomerModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="glass-panel" style={{ width: '400px', padding: '24px', borderRadius: 'var(--radius-lg)', background: 'var(--bg-card)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: '700' }}>Add Quick Customer</h3>
              <button onClick={() => setShowCustomerModal(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleCreateCustomer} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-secondary)' }}>Customer Name</label>
                <input
                  type="text"
                  required
                  value={newCustomer.name}
                  onChange={(e) => setNewCustomer({ ...newCustomer, name: e.target.value })}
                  style={{ width: '100%', padding: '10px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', outline: 'none' }}
                />
              </div>
              <div>
                <label style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-secondary)' }}>Mobile Phone</label>
                <input
                  type="text"
                  required
                  value={newCustomer.phone}
                  onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })}
                  style={{ width: '100%', padding: '10px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', outline: 'none' }}
                />
              </div>
              <button type="submit" style={{ padding: '12px', borderRadius: 'var(--radius-md)', background: 'var(--accent-primary)', color: '#fff', border: 'none', fontWeight: '600', cursor: 'pointer' }}>
                Save & Select Customer
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Payment Method Selection */}
      {showPaymentModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="glass-panel" style={{ width: '440px', padding: '24px', borderRadius: 'var(--radius-lg)', background: 'var(--bg-card)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: '700' }}>Confirm Payment</h3>
              <button onClick={() => setShowPaymentModal(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <div style={{ textAlign: 'center', padding: '16px', background: 'var(--bg-primary)', borderRadius: 'var(--radius-md)', marginBottom: '16px' }}>
              <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Total Amount Payable</span>
              <div style={{ fontSize: '28px', fontWeight: '800', color: 'var(--accent-emerald)' }}>
                {shopSettings.currency_symbol} {grandTotal.toFixed(2)}
              </div>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-secondary)', marginBottom: '8px', display: 'block' }}>Payment Method</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                {[
                  { id: 'CASH', label: 'Cash', icon: DollarSign },
                  { id: 'UPI', label: 'UPI / QR', icon: QrCode },
                  { id: 'CARD', label: 'Card', icon: CreditCard }
                ].map((pm) => {
                  const Icon = pm.icon;
                  return (
                    <button
                      key={pm.id}
                      type="button"
                      onClick={() => setPaymentMethod(pm.id)}
                      style={{
                        padding: '12px',
                        borderRadius: 'var(--radius-md)',
                        background: paymentMethod === pm.id ? 'var(--accent-primary)' : 'var(--bg-primary)',
                        color: paymentMethod === pm.id ? '#ffffff' : 'var(--text-primary)',
                        border: '1px solid var(--border-color)',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        fontWeight: '600'
                      }}
                    >
                      <Icon size={18} /> {pm.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              onClick={handleCheckoutSubmit}
              disabled={submitting}
              style={{
                width: '100%',
                padding: '14px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--accent-emerald)',
                color: '#ffffff',
                border: 'none',
                fontWeight: '700',
                fontSize: '16px',
                cursor: submitting ? 'not-allowed' : 'pointer'
              }}
            >
              {submitting ? 'Confirming Sale...' : 'Confirm & Print Receipt'}
            </button>
          </div>
        </div>
      )}

      {/* Hidden Thermal Receipt Printable Block */}
      {completedSale && (
        <div id="thermal-receipt" style={{ display: 'none' }}>
          <div style={{ textAlign: 'center', marginBottom: '8px' }}>
            <h2 style={{ fontSize: '16px', margin: 0 }}>{shopSettings.shop_name}</h2>
            <p style={{ margin: 0, fontSize: '11px' }}>{shopSettings.address}</p>
            <p style={{ margin: 0, fontSize: '11px' }}>Ph: {shopSettings.phone} | GSTIN: {shopSettings.gst_number}</p>
          </div>

          <div style={{ borderBottom: '1px dashed #000', margin: '6px 0' }} />

          <div style={{ fontSize: '11px' }}>
            <div>Invoice: {completedSale.invoice_number}</div>
            <div>Date: {new Date(completedSale.date_time).toLocaleString()}</div>
            <div>Cashier: {completedSale.cashier_name}</div>
            <div>Customer: {completedSale.customer_name || 'Walk-in'}</div>
          </div>

          <div style={{ borderBottom: '1px dashed #000', margin: '6px 0' }} />

          <table style={{ width: '100%', fontSize: '11px', textAlign: 'left' }}>
            <thead>
              <tr>
                <th>Item</th>
                <th>Qty</th>
                <th>Price</th>
                <th style={{ textAlign: 'right' }}>Total</th>
              </tr>
            </thead>
            <tbody>
              {completedSale.items.map((item) => (
                <tr key={item.id}>
                  <td>{item.product_name} ({item.size_name}/{item.color_name})</td>
                  <td>{item.quantity}</td>
                  <td>{parseFloat(item.unit_price).toFixed(2)}</td>
                  <td style={{ textAlign: 'right' }}>{parseFloat(item.total_price).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div style={{ borderBottom: '1px dashed #000', margin: '6px 0' }} />

          <div style={{ fontSize: '11px', textAlign: 'right' }}>
            <div>Subtotal: {shopSettings.currency_symbol} {parseFloat(completedSale.subtotal).toFixed(2)}</div>
            <div>Discount: {shopSettings.currency_symbol} {parseFloat(completedSale.discount_amount).toFixed(2)}</div>
            <div>GST: {shopSettings.currency_symbol} {parseFloat(completedSale.tax_amount).toFixed(2)}</div>
            <div style={{ fontWeight: 'bold', fontSize: '13px', marginTop: '4px' }}>
              Grand Total: {shopSettings.currency_symbol} {parseFloat(completedSale.grand_total).toFixed(2)}
            </div>
          </div>

          <div style={{ borderBottom: '1px dashed #000', margin: '6px 0' }} />

          <div style={{ textAlign: 'center', fontSize: '11px', marginTop: '8px' }}>
            <p>{shopSettings.receipt_footer}</p>
          </div>
        </div>
      )}
    </div>
  );
};
