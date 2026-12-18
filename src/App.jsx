
import { useState, useEffect } from 'react'
import './App.css'
import cementImage from './assets/cement.png'
import tmtImage from './assets/tmt.png'
import { supabase } from './lib/supabase'
import AdminLogin from './AdminLogin'
import AdminDashboard from './AdminDashboard'

const ADMIN_UID = '5d0794f8-0625-4479-8dd1-f071007226e8'

function App() {
  const [adminUser, setAdminUser] = useState(null)
  const [authChecked, setAuthChecked] = useState(false)

  const [products, setProducts] = useState([])
  const [productsLoading, setProductsLoading] = useState(true)

  const [category, setCategory] = useState('All')
  const [search, setSearch] = useState('')
  const [cart, setCart] = useState([])

  const [customer, setCustomer] = useState({
    name: '',
    phone: '',
    village: '',
    landmark: '',
    address: ''
  })

  useEffect(() => {
    let mounted = true

    async function checkSession() {
      const { data: { session } } = await supabase.auth.getSession()

      if (mounted) {
        setAdminUser(session?.user ?? null)
        setAuthChecked(true)
      }
    }

    checkSession()

    const { data: { subscription } } =
      supabase.auth.onAuthStateChange((_event, session) => {
        if (mounted) setAdminUser(session?.user ?? null)
      })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  async function loadProducts() {
    setProductsLoading(true)

    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Product loading error:', error.message)
    } else {
      const formattedProducts = (data || []).map(product => ({
        ...product,
        stock: Number(product.stock || 0),
        icon: product.category === 'Cement' ? '🏗️' :
              product.category === 'Steel & TMT' ? '🔩' : '🔧',
        image: product.image_url ||
          (product.category === 'Cement' ? cementImage :
           product.category === 'Steel & TMT' ? tmtImage : null)
      }))

      setProducts(formattedProducts)

      setCart(old =>
        old
          .map(item => {
            const latest = formattedProducts.find(p => p.id === item.id)
            if (!latest) return null

            return {
              ...latest,
              qty: Math.min(item.qty, latest.stock)
            }
          })
          .filter(item => item && item.qty > 0)
      )
    }

    setProductsLoading(false)
  }

  useEffect(() => {
    loadProducts()
  }, [])

  if (!authChecked) {
    return <div>Loading...</div>
  }

  if (window.location.pathname === '/admin') {
    if (!adminUser || adminUser.id !== ADMIN_UID) {
      return <AdminLogin onLogin={setAdminUser} />
    }

    return (
      <div>
        <AdminDashboard />
        <button
          onClick={async () => {
            await supabase.auth.signOut()
            setAdminUser(null)
          }}
        >
          Logout
        </button>
      </div>
    )
  }

  const filteredProducts = products.filter(product =>
    (category === 'All' || product.category === category) &&
    (product.name || '').toLowerCase().includes(search.toLowerCase())
  )

  function addToCart(product) {
    if (product.stock <= 0) {
      alert('Sorry, this product is currently out of stock.')
      return
    }

    setCart(old => {
      const existing = old.find(item => item.id === product.id)

      if (existing) {
        if (existing.qty >= product.stock) {
          alert(`Only ${product.stock} units are available.`)
          return old
        }

        return old.map(item =>
          item.id === product.id
            ? { ...item, qty: item.qty + 1 }
            : item
        )
      }

      return [...old, { ...product, qty: 1 }]
    })
  }

  function changeQty(id, amount) {
    const product = products.find(p => p.id === id)
    if (!product) return

    setCart(old =>
      old
        .map(item => {
          if (item.id !== id) return item

          const newQty = item.qty + amount

          if (newQty > product.stock) {
            alert(`Only ${product.stock} units are available.`)
            return item
          }

          return { ...item, qty: newQty }
        })
        .filter(item => item.qty > 0)
    )
  }

  const cartCount = cart.reduce(
    (total, item) => total + item.qty,
    0
  )

  function updateCustomer(field, value) {
    setCustomer(old => ({ ...old, [field]: value }))
  }

  async function orderOnWhatsApp(number) {
    if (!cart.length) return

    if (
      !customer.name.trim() ||
      !customer.phone.trim() ||
      !customer.village.trim() ||
      !customer.address.trim()
    ) {
      alert('Please fill your name, mobile number, village and delivery address.')
      return
    }

    if (!/^[6-9]\d{9}$/.test(customer.phone)) {
      alert('Please enter a valid 10-digit mobile number.')
      return
    }

    const { data, error } = await supabase
      .from('products')
      .select('id, name, stock, is_active, unit')
      .in('id', cart.map(item => item.id))

    if (error) {
      alert('Unable to verify stock. Please try again.')
      return
    }

    const latestProducts = data || []

    for (const item of cart) {
      const latest = latestProducts.find(p => p.id === item.id)

      if (!latest || !latest.is_active) {
        alert(`${item.name} is currently unavailable. Please refresh the page.`)
        await loadProducts()
        return
      }

      if (item.qty > Number(latest.stock || 0)) {
        alert(
          `${item.name}: Only ${latest.stock || 0} units are currently available. Please update your cart.`
        )
        await loadProducts()
        return
      }
    }

    const items = cart.map(item =>
      `${item.name} x ${item.qty} (${item.unit || 'Price on Request'})`
    ).join('\n')

    const message =
      `NEW ORDER - SAI CEMENT AND HARDWARE\n\n` +
      `Customer: ${customer.name}\n` +
      `Mobile: ${customer.phone}\n` +
      `Village/Area: ${customer.village}\n` +
      `Landmark: ${customer.landmark || 'Not provided'}\n` +
      `Address: ${customer.address}, Bundu, Jharkhand\n\n` +
      `ORDER ITEMS:\n${items}\n\n` +
      `Please confirm product prices and delivery charges.`

    window.open(
      `https://wa.me/${number}?text=${encodeURIComponent(message)}`,
      '_blank'
    )
  }

  return (
    <div className="app">

      <header className="navbar">
        <div>
          <h2>SAI <span>CEMENT & HARDWARE</span></h2>
          <small>Your Trusted Building Partner</small>
        </div>

        <button
          className="cart-button"
          onClick={() =>
            document.getElementById('products').scrollIntoView({
              behavior: 'smooth'
            })
          }
        >
          🛒 Cart ({cartCount})
        </button>
      </header>

      <section className="hero">
        <div className="hero-content">
          <p className="tag">YOUR TRUSTED BUILDING PARTNER</p>
          <h1>Build Your Dream.<br />We Deliver Quality.</h1>
          <p>Everything you need for construction, under one roof.</p>

          <button
            onClick={() =>
              document.getElementById('products').scrollIntoView({
                behavior: 'smooth'
              })
            }
          >
            Explore Products →
          </button>
        </div>
      </section>

      <section className="products-section" id="products">
        <div className="section-heading">
          <p className="tag">OUR COLLECTION</p>
          <h2>Construction Essentials</h2>
          <p>Find the right materials for your next project.</p>
        </div>

        <input
          className="search-box"
          placeholder="Search cement, steel, hardware..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />

        <div className="filters">
          {['All', 'Cement', 'Steel & TMT', 'Hardware Items'].map(item => (
            <button
              key={item}
              className={category === item ? 'active' : ''}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="product-grid">
          {productsLoading ? (
            <p>Loading products...</p>
          ) : (
            <>
              {filteredProducts.map(product => (
                <div className="product-card" key={product.id}>
                  <div className="product-image">
                    {product.image ? (
                      <img src={product.image} alt={product.name} />
                    ) : (
                      <span>{product.icon}</span>
                    )}
                  </div>

                  <p className="product-brand">{product.brand}</p>
                  <h3>{product.name}</h3>
                  <p className="product-description">{product.description}</p>

                  <p className="product-price">
                    {product.price != null
                      ? `₹${product.price} / ${product.unit || ''}`
                      : product.unit || 'Price on Request'}
                  </p>

                  <p className="product-stock">
                    {product.stock > 0
                      ? `In Stock: ${product.stock} ${product.unit || 'Units'}`
                      : 'Out of Stock'}
                  </p>

                  <button
                    onClick={() => addToCart(product)}
                    disabled={product.stock <= 0}
                  >
                    {product.stock > 0 ? '+ Add to Cart' : 'Out of Stock'}
                  </button>
                </div>
              ))}

              {filteredProducts.length === 0 && (
                <p>No products found.</p>
              )}
            </>
          )}
        </div>

        {cart.length > 0 && (
          <div className="cart-panel">
            <h2>Your Cart ({cartCount} items)</h2>

            {cart.map(item => (
              <div className="cart-row" key={item.id}>
                <div>
                  <span>{item.name}</span>
                  <p className="cart-stock">
                    Available: {item.stock} {item.unit || 'Units'}
                  </p>
                </div>

                <div className="quantity-controls">
                  <button onClick={() => changeQty(item.id, -1)}>−</button>
                  <span>{item.qty}</span>
                  <button
                    onClick={() => changeQty(item.id, 1)}
                    disabled={item.qty >= item.stock}
                  >
                    +
                  </button>
                </div>
              </div>
            ))}

            <h3 className="checkout-title">Delivery Details</h3>

            <div className="checkout-form">
              <input
                placeholder="Customer Full Name *"
                value={customer.name}
                onChange={e => updateCustomer('name', e.target.value)}
              />

              <input
                placeholder="10-digit Mobile Number *"
                value={customer.phone}
                maxLength={10}
                inputMode="numeric"
                onChange={e =>
                  updateCustomer('phone', e.target.value.replace(/\D/g, ''))
                }
              />

              <input
                placeholder="Village / Area Name *"
                value={customer.village}
                onChange={e => updateCustomer('village', e.target.value)}
              />

              <input
                placeholder="Nearby Landmark (Optional)"
                value={customer.landmark}
                onChange={e => updateCustomer('landmark', e.target.value)}
              />

              <textarea
                placeholder="Complete Delivery Address *"
                value={customer.address}
                onChange={e => updateCustomer('address', e.target.value)}
              />
            </div>

            <p className="delivery-note">
              Delivery available in Bundu and nearby villages, Jharkhand.
            </p>

            <div className="order-buttons">
              <button onClick={() => orderOnWhatsApp('916200574829')}>
                Order on WhatsApp 1
              </button>

              <button onClick={() => orderOnWhatsApp('917261025740')}>
                Order on WhatsApp 2
              </button>
            </div>
          </div>
        )}
      </section>

      <footer>
        <h3>SAI CEMENT & HARDWARE</h3>
        <p>Quality Materials. Stronger Foundations.</p>
        <p>Delivery: Bundu & Nearby Villages, Jharkhand</p>
        <p>© 2026 Sai Cement and Hardware. All rights reserved.</p>
      </footer>
    </div>
  )
}

export default App
