import React, { useState, useEffect, useRef } from 'react';
import client from '../../api/client';
import { useShop } from '../../context/ShopContext';
import { useAuth } from '../../context/AuthContext';
import ProductImage from '../../components/common/ProductImage';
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
  Barcode,
  User,
  Phone,
  ShoppingBag,
  Award,
  RefreshCw,
  Tag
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

  // Customer Search & Selection State
  const [customers, setCustomers] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [customerSearchQuery, setCustomerSearchQuery] = useState('');
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);
  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [newCustomer, setNewCustomer] = useState({ name: '', phone: '', email: '', address: '', notes: '' });

  // Cart State
  const [cart, setCart] = useState([]);
  const [billDiscount, setBillDiscount] = useState(0);

  // Checkout Payment Modal
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [submitting, setSubmitting] = useState(false);

  // Completed Receipt Modal for Printing
  const [completedSale, setCompletedSale] = useState(null);

  const searchInputRef = useRef(null);
  const customerInputRef = useRef(null);

  const syncCatalog = () => {
    Promise.all([
      client.get(`/catalog/products/pos_search/?_t=${Date.now()}&q=${encodeURIComponent(searchQuery)}`),
      client.get(`/catalog/categories/?_t=${Date.now()}`)
    ])
      .then(([prodRes, catRes]) => {
        setProducts(prodRes.data);
        setCategories(catRes.data.results || catRes.data);
      })
      .catch((err) => console.error('Sync error:', err));
  };

  useEffect(() => {
    fetchInitialData();

    window.addEventListener('focus', syncCatalog);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') syncCatalog();
    };
    document.addEventListener('visibilitychange', handleVisibility);

    // Silent background auto-sync every 8 seconds
    const intervalId = setInterval(syncCatalog, 8000);

    return () => {
      window.removeEventListener('focus', syncCatalog);
      document.removeEventListener('visibilitychange', handleVisibility);
      clearInterval(intervalId);
    };
  }, [searchQuery]);

  // Keyboard Shortcuts Listener (F2: Search, F4: Customer, F8: Payment, Esc: Close)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'F2') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'F4') {
        e.preventDefault();
        customerInputRef.current?.focus();
      } else if (e.key === 'F8') {
        e.preventDefault();
        if (cart.length > 0) setShowPaymentModal(true);
      } else if (e.key === 'Escape') {
        setSelectedProductForVariant(null);
        setShowCustomerModal(false);
        setShowPaymentModal(false);
        setShowCustomerDropdown(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [cart]);

  const fetchInitialData = async () => {
    setLoading(true);
    try {
      const [prodRes, catRes, custRes] = await Promise.all([
        client.get(`/catalog/products/pos_search/?_t=${Date.now()}&q=${encodeURIComponent(searchQuery)}`),
        client.get(`/catalog/categories/?_t=${Date.now()}`),
        client.get(`/crm/customers/?_t=${Date.now()}`)
      ]);
      setProducts(prodRes.data);
      setCategories(catRes.data.results || catRes.data);
      setCustomers(custRes.data.results || custRes.data);
    } catch (err) {
      console.error('Failed to load POS data:', err);
      showToast('Error loading product catalog', 'error');
    } finally {
      setLoading(false);
    }
  };

  const manualSyncCatalog = async () => {
    setLoading(true);
    try {
      setSelectedCategory('ALL');
      const [prodRes, catRes] = await Promise.all([
        client.get(`/catalog/products/pos_search/?_t=${Date.now()}&q=${encodeURIComponent(searchQuery)}`),
        client.get(`/catalog/categories/?_t=${Date.now()}`)
      ]);
      setProducts(prodRes.data);
      setCategories(catRes.data.results || catRes.data);
      showToast('Catalog & categories synchronized!', 'success');
    } catch (err) {
      showToast('Sync failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (query) => {
    setSearchQuery(query);
    try {
      const res = await client.get(`/catalog/products/pos_search/?_t=${Date.now()}&q=${encodeURIComponent(query)}`);
      setProducts(res.data);
    } catch (err) {
      console.error('Search failed:', err);
    }
  };

  const handleBarcodeSubmit = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    try {
      const res = await client.get(`/catalog/products/scan_barcode/?_t=${Date.now()}&code=${encodeURIComponent(searchQuery.trim())}`);
      if (res.data.type === 'variant') {
        addToCart(res.data.variant, res.data.product);
        setSearchQuery('');
        showToast(`Added ${res.data.product.name} (${res.data.variant.size_name}/${res.data.variant.color_name})`, 'success');
      } else if (res.data.type === 'product') {
        setSelectedProductForVariant(res.data.product);
        setSearchQuery('');
      }
    } catch (err) {
      // Fallback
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
            product_image: product.image_url || product.image || variant.product_image,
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

  // Customer creation
  const handleOpenCustomerModal = (initialQuery = '') => {
    const isDigits = /^\d+$/.test(initialQuery.trim());
    setNewCustomer({
      name: isDigits ? '' : initialQuery.trim(),
      phone: isDigits ? initialQuery.trim() : '',
      email: '',
      address: '',
      notes: ''
    });
    setShowCustomerModal(true);
    setShowCustomerDropdown(false);
  };

  const handleCreateCustomer = async (e) => {
    e.preventDefault();
    try {
      const res = await client.post('/crm/customers/', newCustomer);
      setCustomers((prev) => [res.data, ...prev]);
      setSelectedCustomer(res.data);
      setShowCustomerModal(false);
      setCustomerSearchQuery('');
      setNewCustomer({ name: '', phone: '', email: '', address: '', notes: '' });
      showToast(`Customer ${res.data.name} created!`, 'success');
    } catch (err) {
      console.error('Failed to create customer:', err);
      const errMsg = err.response?.data?.phone?.[0] || err.response?.data?.detail || 'Failed to create customer';
      showToast(errMsg, 'error');
    }
  };

  // Customer Filtering & Auto-detection
  const filteredCustomers = customers.filter((c) => {
    const q = customerSearchQuery.toLowerCase().trim();
    if (!q) return true;
    return c.name.toLowerCase().includes(q) || c.phone.includes(q);
  });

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

      // Refresh customers metrics if customer was attached
      fetchInitialData();
      
      // Reset state
      setCart([]);
      setBillDiscount(0);
      setSelectedCustomer(null);
      setCustomerSearchQuery('');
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

  const normalizeCat = (str) => (str || '').toLowerCase().replace(/[\s\-_]/g, '');

  const filteredProducts = products.filter((p) => {
    if (selectedCategory === 'ALL') return true;
    const target = normalizeCat(selectedCategory);
    return (
      normalizeCat(p.category_name) === target ||
      normalizeCat(p.parent_category_name) === target
    );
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
          <button
            type="button"
            onClick={manualSyncCatalog}
            disabled={loading}
            title="Refresh catalog and stock levels"
            style={{
              padding: '12px 16px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--bg-card)',
              color: 'var(--accent-emerald)',
              border: '1px solid var(--accent-emerald)',
              fontWeight: '600',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <RefreshCw size={18} style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }} /> Sync
          </button>
        </form>

        {/* Category Pills */}
        <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px', alignItems: 'center' }}>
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
                padding: '4px 12px 4px 6px',
                borderRadius: 'var(--radius-full)',
                background: selectedCategory === cat.name ? 'var(--accent-primary)' : 'var(--bg-card)',
                color: selectedCategory === cat.name ? '#ffffff' : 'var(--text-secondary)',
                border: '1px solid var(--border-color)',
                fontSize: '13px',
                fontWeight: '600',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              <ProductImage
                src={cat.image_url || cat.image}
                alt={cat.name}
                size="24px"
                aspectRatio="1/1"
                borderRadius="50%"
                fallbackIcon={Tag}
                iconSize={13}
              />
              <span>{cat.name}</span>
            </button>
          ))}
        </div>

        {/* Products Grid with Product Images */}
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
                padding: '12px',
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
              <div style={{ marginBottom: '10px', position: 'relative' }}>
                <ProductImage
                  src={prod.image_url || prod.image}
                  alt={prod.name}
                  width="100%"
                  aspectRatio="1/1"
                  objectFit="cover"
                  borderRadius="var(--radius-md)"
                />
                <span
                  style={{
                    position: 'absolute',
                    top: '6px',
                    left: '6px',
                    fontSize: '10px',
                    fontWeight: '700',
                    color: '#ffffff',
                    background: 'rgba(15, 23, 42, 0.75)',
                    backdropFilter: 'blur(4px)',
                    padding: '2px 6px',
                    borderRadius: 'var(--radius-sm)'
                  }}
                >
                  {prod.category_name}
                </span>
              </div>

              <div>
                <h4 style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '2px', lineHeight: '1.3' }}>
                  {prod.name}
                </h4>
                <p style={{ fontSize: '11px', color: 'var(--text-muted)', margin: 0 }}>SKU: {prod.sku}</p>
              </div>

              <div style={{ marginTop: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '15px', fontWeight: '800', color: 'var(--accent-emerald)' }}>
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

      {/* Right Panel: Cart & Customer Selection */}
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

        {/* CUSTOMER SECTION WITH AUTO-DETECTION */}
        <div style={{ marginBottom: '14px', position: 'relative' }}>
          {selectedCustomer ? (
            /* Selected Customer Card */
            <div
              style={{
                padding: '12px',
                borderRadius: 'var(--radius-md)',
                background: 'linear-gradient(135deg, rgba(37, 99, 235, 0.12), rgba(16, 185, 129, 0.08))',
                border: '1px solid var(--accent-primary)',
                display: 'flex',
                justify: 'space-between',
                alignItems: 'center'
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '2px' }}>
                  <User size={15} color="var(--accent-primary)" />
                  <span style={{ fontSize: '14px', fontWeight: '700', color: 'var(--text-primary)' }}>
                    {selectedCustomer.name}
                  </span>
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'flex', gap: '10px' }}>
                  <span>📞 {selectedCustomer.phone}</span>
                  <span>🛍️ {selectedCustomer.total_purchases_count || 0} visits</span>
                  <span>💰 {shopSettings.currency_symbol}{parseFloat(selectedCustomer.total_spent || 0).toFixed(0)}</span>
                </div>
              </div>
              <button
                onClick={() => setSelectedCustomer(null)}
                style={{
                  background: 'rgba(239, 68, 68, 0.15)',
                  border: 'none',
                  color: 'var(--accent-rose)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '4px 8px',
                  fontSize: '11px',
                  fontWeight: '600',
                  cursor: 'pointer'
                }}
              >
                Change
              </button>
            </div>
          ) : (
            /* Customer Search & Quick Add Input */
            <div style={{ position: 'relative' }}>
              <div style={{ display: 'flex', gap: '8px' }}>
                <div style={{ position: 'relative', flex: 1 }}>
                  <Search size={16} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    ref={customerInputRef}
                    type="text"
                    placeholder="Search customer by name or phone (F4)..."
                    value={customerSearchQuery}
                    onFocus={() => setShowCustomerDropdown(true)}
                    onChange={(e) => {
                      setCustomerSearchQuery(e.target.value);
                      setShowCustomerDropdown(true);
                    }}
                    style={{
                      width: '100%',
                      padding: '8px 10px 8px 34px',
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--bg-primary)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-primary)',
                      fontSize: '13px',
                      outline: 'none'
                    }}
                  />
                </div>
                <button
                  onClick={() => handleOpenCustomerModal(customerSearchQuery)}
                  title="+ New Customer"
                  style={{
                    padding: '8px 12px',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--accent-primary)',
                    color: '#ffffff',
                    border: 'none',
                    fontWeight: '600',
                    fontSize: '12px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    whiteSpace: 'nowrap'
                  }}
                >
                  <UserPlus size={15} /> + New
                </button>
              </div>

              {/* Customer Auto-Detection Dropdown Menu */}
              {showCustomerDropdown && (
                <div
                  style={{
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    right: 0,
                    marginTop: '4px',
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    boxShadow: 'var(--shadow-lg)',
                    zIndex: 100,
                    maxHeight: '220px',
                    overflowY: 'auto'
                  }}
                >
                  {filteredCustomers.length > 0 ? (
                    filteredCustomers.map((cust) => (
                      <div
                        key={cust.id}
                        onClick={() => {
                          setSelectedCustomer(cust);
                          setShowCustomerDropdown(false);
                        }}
                        style={{
                          padding: '10px 12px',
                          borderBottom: '1px solid var(--border-color)',
                          cursor: 'pointer',
                          display: 'flex',
                          justify: 'space-between',
                          alignItems: 'center',
                          fontSize: '13px'
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--bg-primary)')}
                        onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                      >
                        <div>
                          <div style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{cust.name}</div>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Phone: {cust.phone}</div>
                        </div>
                        <div style={{ textAlign: 'right', fontSize: '11px', color: 'var(--text-secondary)' }}>
                          <div>{cust.total_purchases_count || 0} visits</div>
                          <div style={{ fontWeight: '700', color: 'var(--accent-emerald)' }}>
                            {shopSettings.currency_symbol}{parseFloat(cust.total_spent || 0).toFixed(0)}
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div style={{ padding: '12px', textAlign: 'center' }}>
                      <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px' }}>
                        No customer found matching "{customerSearchQuery}"
                      </p>
                      <button
                        onClick={() => handleOpenCustomerModal(customerSearchQuery)}
                        style={{
                          padding: '6px 12px',
                          borderRadius: 'var(--radius-md)',
                          background: 'var(--accent-indigo)',
                          color: '#fff',
                          border: 'none',
                          fontSize: '12px',
                          fontWeight: '600',
                          cursor: 'pointer'
                        }}
                      >
                        + Create "{customerSearchQuery || 'New Customer'}"
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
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
                  alignItems: 'center',
                  gap: '10px'
                }}
              >
                <ProductImage src={item.product_image} alt={item.product_name} width="40px" height="40px" borderRadius="var(--radius-sm)" />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '13px', fontWeight: '600', color: 'var(--text-primary)' }}>
                    {item.product_name}
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    Size: {item.size_name} | Color: {item.color_name}
                  </div>
                  <div style={{ fontSize: '13px', fontWeight: '700', color: 'var(--accent-emerald)', marginTop: '2px' }}>
                    {shopSettings.currency_symbol} {item.selling_price.toFixed(2)}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <button
                    onClick={() => updateCartQty(item.variant_id, -1)}
                    style={{ padding: '4px', borderRadius: '4px', background: 'var(--bg-tertiary)', border: 'none', color: '#fff', cursor: 'pointer' }}
                  >
                    <Minus size={14} />
                  </button>
                  <span style={{ fontSize: '13px', fontWeight: '700', minWidth: '20px', textAlign: 'center' }}>{item.quantity}</span>
                  <button
                    onClick={() => updateCartQty(item.variant_id, 1)}
                    style={{ padding: '4px', borderRadius: '4px', background: 'var(--bg-tertiary)', border: 'none', color: '#fff', cursor: 'pointer' }}
                  >
                    <Plus size={14} />
                  </button>
                  <button
                    onClick={() => removeFromCart(item.variant_id)}
                    style={{ padding: '4px', borderRadius: '4px', background: 'rgba(239, 68, 68, 0.15)', border: 'none', color: 'var(--accent-rose)', cursor: 'pointer', marginLeft: '4px' }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Billing Totals & Checkout Button */}
        <div style={{ marginTop: '14px', paddingTop: '12px', borderTop: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: 'var(--text-secondary)' }}>
            <span>Subtotal</span>
            <span>{shopSettings.currency_symbol} {subtotal.toFixed(2)}</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: 'var(--text-secondary)' }}>
            <span>Tax (GST)</span>
            <span>{shopSettings.currency_symbol} {taxTotal.toFixed(2)}</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13px' }}>
            <span>Bill Discount</span>
            <input
              type="number"
              value={billDiscount}
              onChange={(e) => setBillDiscount(e.target.value)}
              style={{ width: '80px', padding: '4px 8px', textAlign: 'right', borderRadius: 'var(--radius-sm)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: '#fff', fontSize: '12px' }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '18px', fontWeight: '800', color: 'var(--text-primary)', marginTop: '4px' }}>
            <span>Grand Total</span>
            <span style={{ color: 'var(--accent-emerald)' }}>{shopSettings.currency_symbol} {grandTotal.toFixed(2)}</span>
          </div>

          <button
            onClick={() => {
              if (cart.length === 0) {
                showToast('Add products to cart before checkout', 'error');
                return;
              }
              setShowPaymentModal(true);
            }}
            disabled={cart.length === 0}
            style={{
              marginTop: '10px',
              width: '100%',
              padding: '14px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--accent-primary)',
              color: '#ffffff',
              border: 'none',
              fontWeight: '700',
              fontSize: '16px',
              cursor: cart.length === 0 ? 'not-allowed' : 'pointer',
              boxShadow: 'var(--shadow-glow)'
            }}
          >
            Pay & Checkout ({shopSettings.currency_symbol}{grandTotal.toFixed(2)}) (F8)
          </button>
        </div>
      </div>

      {/* Modal: Variant Selector Modal when clicking a Product with multiple sizes/colors */}
      {selectedProductForVariant && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="glass-panel" style={{ width: '450px', padding: '24px', borderRadius: 'var(--radius-lg)', background: 'var(--bg-card)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <ProductImage src={selectedProductForVariant.image_url || selectedProductForVariant.image} alt={selectedProductForVariant.name} width="48px" height="48px" />
                <div>
                  <h3 style={{ fontSize: '16px', fontWeight: '700', margin: 0 }}>{selectedProductForVariant.name}</h3>
                  <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: 0 }}>Select Size & Color Variant</p>
                </div>
              </div>
              <button onClick={() => setSelectedProductForVariant(null)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '300px', overflowY: 'auto' }}>
              {selectedProductForVariant.variants.map((v) => (
                <div
                  key={v.id}
                  onClick={() => addToCart(v, selectedProductForVariant)}
                  style={{
                    padding: '10px 14px',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--bg-primary)',
                    border: '1px solid var(--border-color)',
                    cursor: v.stock_quantity > 0 ? 'pointer' : 'not-allowed',
                    opacity: v.stock_quantity > 0 ? 1 : 0.5,
                    display: 'flex',
                    justify: 'space-between',
                    alignItems: 'center'
                  }}
                >
                  <div>
                    <span style={{ fontSize: '14px', fontWeight: '700', color: 'var(--text-primary)' }}>
                      Size: {v.size_name} | Color: {v.color_name}
                    </span>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>SKU: {v.sku}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '14px', fontWeight: '700', color: 'var(--accent-emerald)' }}>
                      {shopSettings.currency_symbol} {parseFloat(v.selling_price || selectedProductForVariant.selling_price).toFixed(2)}
                    </div>
                    <div style={{ fontSize: '11px', color: v.stock_quantity > 0 ? 'var(--text-secondary)' : 'var(--accent-rose)' }}>
                      Stock: {v.stock_quantity}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Add New Customer */}
      {showCustomerModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="glass-panel" style={{ width: '420px', padding: '24px', borderRadius: 'var(--radius-lg)', background: 'var(--bg-card)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: '700' }}>Register Customer</h3>
              <button onClick={() => setShowCustomerModal(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateCustomer} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '12px', fontWeight: '600' }}>Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="John Doe"
                  value={newCustomer.name}
                  onChange={(e) => setNewCustomer({ ...newCustomer, name: e.target.value })}
                  style={{ width: '100%', padding: '10px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: '#fff' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: '600' }}>Mobile Phone Number *</label>
                <input
                  type="text"
                  required
                  placeholder="9876543210"
                  value={newCustomer.phone}
                  onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })}
                  style={{ width: '100%', padding: '10px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: '#fff' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: '600' }}>Email Address (Optional)</label>
                <input
                  type="email"
                  placeholder="customer@example.com"
                  value={newCustomer.email}
                  onChange={(e) => setNewCustomer({ ...newCustomer, email: e.target.value })}
                  style={{ width: '100%', padding: '10px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: '#fff' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: '600' }}>Address (Optional)</label>
                <input
                  type="text"
                  placeholder="Street, City"
                  value={newCustomer.address}
                  onChange={(e) => setNewCustomer({ ...newCustomer, address: e.target.value })}
                  style={{ width: '100%', padding: '10px', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: '#fff' }}
                />
              </div>

              <button
                type="submit"
                style={{ marginTop: '8px', padding: '12px', borderRadius: 'var(--radius-md)', background: 'var(--accent-primary)', color: '#fff', border: 'none', fontWeight: '600', cursor: 'pointer' }}
              >
                Save & Select Customer
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Payment Method Modal */}
      {showPaymentModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="glass-panel" style={{ width: '420px', padding: '24px', borderRadius: 'var(--radius-lg)', background: 'var(--bg-card)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: '700' }}>Confirm Payment</h3>
              <button onClick={() => setShowPaymentModal(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <div style={{ marginBottom: '16px', background: 'var(--bg-primary)', padding: '12px', borderRadius: 'var(--radius-md)', textAlign: 'center' }}>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Amount Payable</div>
              <div style={{ fontSize: '26px', fontWeight: '800', color: 'var(--accent-emerald)' }}>
                {shopSettings.currency_symbol} {grandTotal.toFixed(2)}
              </div>
              {selectedCustomer && (
                <div style={{ fontSize: '12px', color: 'var(--accent-primary)', marginTop: '4px' }}>
                  Customer: {selectedCustomer.name} ({selectedCustomer.phone})
                </div>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '20px' }}>
              {[
                { id: 'CASH', label: 'Cash', icon: DollarSign },
                { id: 'UPI', label: 'UPI / QR Code', icon: QrCode },
                { id: 'CARD', label: 'Credit/Debit Card', icon: CreditCard },
                { id: 'BANK_TRANSFER', label: 'Bank Transfer', icon: CreditCard }
              ].map((m) => {
                const IconComp = m.icon;
                const active = paymentMethod === m.id;
                return (
                  <button
                    key={m.id}
                    onClick={() => setPaymentMethod(m.id)}
                    style={{
                      padding: '14px',
                      borderRadius: 'var(--radius-md)',
                      background: active ? 'var(--accent-primary)' : 'var(--bg-primary)',
                      color: active ? '#ffffff' : 'var(--text-secondary)',
                      border: '1px solid var(--border-color)',
                      fontWeight: '600',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px'
                    }}
                  >
                    <IconComp size={18} /> {m.label}
                  </button>
                );
              })}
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
            {completedSale.customer_name ? (
              <>
                <div>Customer Name: {completedSale.customer_name}</div>
                {completedSale.customer_phone && <div>Customer Phone: {completedSale.customer_phone}</div>}
              </>
            ) : null}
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

export default POSPage;
