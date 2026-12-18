
import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'

function AdminDashboard() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [editingId, setEditingId] = useState(null)

  const emptyForm = {
    name: '',
    category: 'Cement',
    brand: '',
    description: '',
    price: '',
    unit: 'Per Bag',
    stock: 0,
    image_url: '',
    is_active: true
  }

  const [form, setForm] = useState(emptyForm)

  async function loadProducts() {
    setLoading(true)
    setError('')

    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) setError(error.message)
    else setProducts(data || [])

    setLoading(false)
  }

  useEffect(() => {
    loadProducts()
  }, [])

  function updateField(field, value) {
    setForm(old => ({ ...old, [field]: value }))
  }

  function resetForm() {
    setForm(emptyForm)
    setEditingId(null)
  }

  function editProduct(product) {
    setEditingId(product.id)

    setForm({
      name: product.name || '',
      category: product.category || 'Cement',
      brand: product.brand || '',
      description: product.description || '',
      price: product.price ?? '',
      unit: product.unit || 'Per Bag',
      stock: product.stock ?? 0,
      image_url: product.image_url || '',
      is_active: product.is_active ?? true
    })

    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function saveProduct(e) {
    e.preventDefault()
    setSaving(true)
    setError('')

    const stockValue = Number(form.stock)
    const priceValue = form.price === '' ? null : Number(form.price)

    if (!Number.isInteger(stockValue) || stockValue < 0) {
      setError('Stock must be a valid non-negative whole number.')
      setSaving(false)
      return
    }

    if (priceValue !== null && (!Number.isFinite(priceValue) || priceValue < 0)) {
      setError('Please enter a valid price.')
      setSaving(false)
      return
    }

    const productData = {
      name: form.name.trim(),
      category: form.category,
      brand: form.brand.trim(),
      description: form.description.trim(),
      price: priceValue,
      unit: form.unit.trim(),
      stock: stockValue,
      image_url: form.image_url.trim(),
      is_active: form.is_active
    }

    const result = editingId
      ? await supabase
          .from('products')
          .update(productData)
          .eq('id', editingId)
      : await supabase
          .from('products')
          .insert([productData])

    if (result.error) {
      setError(result.error.message)
    } else {
      resetForm()
      await loadProducts()
    }

    setSaving(false)
  }

  async function deleteProduct(id) {
    if (!window.confirm('Are you sure you want to delete this product?')) return

    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', id)

    if (error) setError(error.message)
    else await loadProducts()
  }

  const activeCount = products.filter(p => p.is_active).length
  const hiddenCount = products.length - activeCount
  const totalStock = products.reduce(
    (total, product) => total + Number(product.stock || 0),
    0
  )
  const lowStockCount = products.filter(
    p => p.is_active && Number(p.stock || 0) > 0 && Number(p.stock) <= 5
  ).length
  const outOfStockCount = products.filter(
    p => p.is_active && Number(p.stock || 0) === 0
  ).length

  return (
    <div className="admin-page">

      <aside className="admin-sidebar">
        <div className="admin-brand">
          <div className="admin-brand-icon">S</div>
          <div>
            <h2>SAI <span>HARDWARE</span></h2>
            <small>ADMIN PANEL</small>
          </div>
        </div>

        <div className="sidebar-label">WORKSPACE</div>
        <div className="sidebar-link active">
          <span>▦</span> Dashboard
        </div>
        <div className="sidebar-link">
          <span>◈</span> Products
        </div>

        <div className="sidebar-bottom">
          <div className="admin-avatar">A</div>
          <div>
            <strong>Administrator</strong>
            <small>Shop Management</small>
          </div>
        </div>
      </aside>

      <main className="admin-main">

        <header className="admin-topbar">
          <div>
            <p className="admin-breadcrumb">Workspace / Dashboard</p>
            <h1>Dashboard Overview</h1>
          </div>
          <div className="admin-status">
            <span></span> System Online
          </div>
        </header>

        <section className="admin-welcome">
          <div>
            <p>WELCOME BACK, ADMIN</p>
            <h2>Manage your shop.</h2>
            <span>Everything you need to manage your product catalogue.</span>
          </div>
          <div className="welcome-icon">🏗️</div>
        </section>

        <section className="admin-stats">

          <div className="admin-stat-card">
            <div className="stat-icon orange">▦</div>
            <div>
              <small>Total Products</small>
              <h2>{products.length}</h2>
            </div>
          </div>

          <div className="admin-stat-card">
            <div className="stat-icon green">✓</div>
            <div>
              <small>Active Products</small>
              <h2>{activeCount}</h2>
            </div>
          </div>

          <div className="admin-stat-card">
            <div className="stat-icon grey">◌</div>
            <div>
              <small>Hidden Products</small>
              <h2>{hiddenCount}</h2>
            </div>
          </div>

          <div className="admin-stat-card">
            <div className="stat-icon orange">📦</div>
            <div>
              <small>Total Stock Units</small>
              <h2>{totalStock}</h2>
            </div>
          </div>

          <div className="admin-stat-card">
            <div className="stat-icon grey">⚠️</div>
            <div>
              <small>Low Stock Products</small>
              <h2>{lowStockCount}</h2>
            </div>
          </div>

          <div className="admin-stat-card">
            <div className="stat-icon grey">!</div>
            <div>
              <small>Out of Stock</small>
              <h2>{outOfStockCount}</h2>
            </div>
          </div>

        </section>

        <section className="admin-form-section">

          <div className="admin-section-heading">
            <div>
              <p>PRODUCT MANAGEMENT</p>
              <h2>{editingId ? 'Edit Product' : 'Add New Product'}</h2>
            </div>

            {editingId && (
              <button className="admin-cancel" type="button" onClick={resetForm}>
                Cancel Edit
              </button>
            )}
          </div>

          <form className="admin-product-form" onSubmit={saveProduct}>

            <div className="admin-form-grid">

              <label>
                Product Name *
                <input
                  placeholder="e.g. Ambuja Cement"
                  value={form.name}
                  onChange={e => updateField('name', e.target.value)}
                  required
                />
              </label>

              <label>
                Category *
                <select
                  value={form.category}
                  onChange={e => updateField('category', e.target.value)}
                >
                  <option>Cement</option>
                  <option>Steel & TMT</option>
                  <option>Hardware Items</option>
                </select>
              </label>

              <label>
                Brand Name
                <input
                  placeholder="e.g. Ambuja"
                  value={form.brand}
                  onChange={e => updateField('brand', e.target.value)}
                />
              </label>

              <label>
                Price (₹)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="Leave blank if not decided"
                  value={form.price}
                  onChange={e => updateField('price', e.target.value)}
                />
              </label>

              <label>
                Selling Unit
                <input
                  placeholder="Per Bag / Per Kg / Per Piece"
                  value={form.unit}
                  onChange={e => updateField('unit', e.target.value)}
                />
              </label>

              <label>
                Available Stock
                <input
                  type="number"
                  min="0"
                  step="1"
                  placeholder="Enter stock quantity"
                  value={form.stock}
                  onChange={e => updateField('stock', e.target.value)}
                  required
                />
              </label>

              <label>
                Product Image URL
                <input
                  placeholder="Paste image URL (optional)"
                  value={form.image_url}
                  onChange={e => updateField('image_url', e.target.value)}
                />
              </label>

            </div>

            <label className="admin-full-field">
              Product Description
              <textarea
                placeholder="Write a short product description..."
                value={form.description}
                onChange={e => updateField('description', e.target.value)}
                rows="3"
              />
            </label>

            <label className="admin-visibility">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={e => updateField('is_active', e.target.checked)}
              />
              <span>
                <strong>Show product on website</strong>
                <small>Customers can see this product when enabled.</small>
              </span>
            </label>

            {error && <p className="admin-error">{error}</p>}

            <button className="admin-save-button" type="submit" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Update Product →' : '+ Add Product'}
            </button>

          </form>
        </section>

        <section className="admin-products-section">

          <div className="admin-section-heading">
            <div>
              <p>YOUR INVENTORY CATALOGUE</p>
              <h2>Product List</h2>
            </div>
            <span className="product-count">{products.length} Products</span>
          </div>

          {loading ? (
            <p className="admin-empty">Loading products...</p>
          ) : products.length === 0 ? (
            <p className="admin-empty">No products added yet.</p>
          ) : (

            <div className="admin-products-grid">

              {products.map(product => (
                <div className="admin-product-card" key={product.id}>

                  <div className="admin-product-card-top">
                    <div className="admin-product-symbol">📦</div>

                    <span className={product.is_active ? 'status-active' : 'status-hidden'}>
                      {product.is_active ? '● Active' : '● Hidden'}
                    </span>
                  </div>

                  <p className="admin-product-category">{product.category}</p>
                  <h3>{product.name}</h3>
                  <p className="admin-product-brand">
                    {product.brand || 'No brand added'}
                  </p>

                  <div className="admin-product-price">
                    {product.price != null
                      ? `₹${product.price}`
                      : 'Price not set'}
                    <small>{product.unit || ''}</small>
                  </div>

                  <div className="admin-stock-info">
                    <span>Available Stock</span>
                    <strong>{product.stock ?? 0} {product.unit || 'Units'}</strong>
                  </div>

                  <div className="admin-card-actions">
                    <button onClick={() => editProduct(product)}>✎ Edit</button>
                    <button onClick={() => deleteProduct(product.id)}>Delete</button>
                  </div>

                </div>
              ))}

            </div>
          )}
        </section>

        <footer className="admin-footer">
          © 2026 Sai Cement and Hardware · Admin Dashboard
        </footer>

      </main>
    </div>
  )
}

export default AdminDashboard
