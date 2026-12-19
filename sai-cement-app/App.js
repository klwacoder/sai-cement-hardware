
import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TextInput,
  Pressable,
  StatusBar,
  Image,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { supabase } from './lib/supabase';

const categories = [
  { name: 'All', value: 'All', icon: '🏪' },
  { name: 'Cement', value: 'Cement', icon: '🏗️' },
  { name: 'Steel & TMT', value: 'Steel & TMT', icon: '🔩' },
  { name: 'Hardware', value: 'Hardware Items', icon: '🛠️' },
];

function getProductIcon(category = '') {
  const value = category.toLowerCase();

  if (value.includes('cement')) return '🧱';
  if (value.includes('steel') || value.includes('tmt')) return '🔩';
  return '🛠️';
}

function formatPrice(price, unit) {
  if (price === null || price === undefined || Number(price) <= 0) {
    return 'Price on Request';
  }

  return `₹${Number(price).toLocaleString('en-IN')}${unit ? ` / ${unit}` : ''}`;
}

export default function App() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState([]);
  const [activeTab, setActiveTab] = useState('Home');

  useEffect(() => {
    loadProducts();
  }, []);

  async function loadProducts() {
    setLoading(true);
    setError('');

    try {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setProducts(data || []);
    } catch (err) {
      console.log('Products error:', err.message);
      setError(err.message || 'Unable to load products.');
    } finally {
      setLoading(false);
    }
  }

  const filteredProducts = products.filter((product) => {
    const categoryMatches =
      selectedCategory === 'All' ||
      product.category === selectedCategory ||
      (selectedCategory === 'Hardware Items' &&
        product.category === 'Hardware');

    const searchText = search.toLowerCase();

    const searchMatches =
      (product.name || '').toLowerCase().includes(searchText) ||
      (product.brand || '').toLowerCase().includes(searchText) ||
      (product.description || '').toLowerCase().includes(searchText);

    return categoryMatches && searchMatches;
  });

  function addToCart(product) {
    const existing = cart.find((item) => item.id === product.id);

    if (
      product.stock !== null &&
      product.stock !== undefined &&
      Number(product.stock) <= (existing?.quantity || 0)
    ) {
      Alert.alert('Stock unavailable', 'Available stock limit reached.');
      return;
    }

    setCart((previous) => {
      const found = previous.find((item) => item.id === product.id);

      if (found) {
        return previous.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...previous, { ...product, quantity: 1 }];
    });
  }

  function updateQuantity(productId, change) {
    setCart((previous) =>
      previous
        .map((item) => {
          if (item.id !== productId) return item;

          const newQuantity = item.quantity + change;

          if (newQuantity <= 0) return null;

          if (
            item.stock !== null &&
            item.stock !== undefined &&
            newQuantity > Number(item.stock)
          ) {
            Alert.alert('Stock unavailable', 'Available stock limit reached.');
            return item;
          }

          return { ...item, quantity: newQuantity };
        })
        .filter(Boolean)
    );
  }

  const cartCount = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const cartTotal = cart.reduce(
    (total, item) => total + Number(item.price || 0) * item.quantity,
    0
  );

  function renderProduct(product) {
    const outOfStock =
      product.stock !== null &&
      product.stock !== undefined &&
      Number(product.stock) <= 0;

    return (
      <View style={styles.productCard} key={product.id}>
        <View style={styles.productImage}>
          {product.image_url ? (
            <Image
              source={{ uri: product.image_url }}
              style={styles.productPhoto}
              resizeMode="contain"
            />
          ) : (
            <Text style={styles.productEmoji}>
              {getProductIcon(product.category)}
            </Text>
          )}
        </View>

        <Text style={styles.productBrand}>
          {product.brand || product.category}
        </Text>

        <Text style={styles.productName} numberOfLines={2}>
          {product.name}
        </Text>

        <Text style={styles.productPrice}>
          {formatPrice(product.price, product.unit)}
        </Text>

        {outOfStock ? (
          <Text style={styles.outOfStock}>Out of Stock</Text>
        ) : (
          <Pressable
            style={styles.addButton}
            onPress={() => addToCart(product)}
          >
            <Text style={styles.addButtonText}>+ ADD TO CART</Text>
          </Pressable>
        )}
      </View>
    );
  }

  function renderHome() {
    return (
      <>
        <View style={styles.banner}>
          <Text style={styles.bannerSmall}>WELCOME TO SAI CEMENT</Text>
          <Text style={styles.bannerTitle}>
            Build Stronger.{'\n'}Build Better.
          </Text>
          <Text style={styles.bannerSub}>
            Your trusted construction materials store.
          </Text>
          <Text style={styles.bannerEmoji}>🏗️</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Shop By Category</Text>

          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {categories.map((category) => (
              <Pressable
                key={category.name}
                onPress={() => setSelectedCategory(category.value)}
                style={[
                  styles.category,
                  selectedCategory === category.value &&
                    styles.activeCategory,
                ]}
              >
                <Text style={styles.categoryIcon}>{category.icon}</Text>
                <Text
                  style={[
                    styles.categoryName,
                    selectedCategory === category.value &&
                      styles.activeCategoryText,
                  ]}
                >
                  {category.name}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        <View style={styles.section}>
          <View style={styles.headingRow}>
            <Text style={styles.sectionTitle}>Popular Products</Text>
            <Text style={styles.productCount}>
              {filteredProducts.length} Products
            </Text>
          </View>

          {loading ? (
            <ActivityIndicator
              size="large"
              color="#1455A0"
              style={styles.loader}
            />
          ) : error ? (
            <View style={styles.messageBox}>
              <Text style={styles.errorText}>{error}</Text>
              <Pressable style={styles.retryButton} onPress={loadProducts}>
                <Text style={styles.retryText}>Try Again</Text>
              </Pressable>
            </View>
          ) : filteredProducts.length === 0 ? (
            <Text style={styles.emptyText}>No products found.</Text>
          ) : (
            <View style={styles.productGrid}>
              {filteredProducts.map(renderProduct)}
            </View>
          )}
        </View>
      </>
    );
  }

  function renderCart() {
    return (
      <View style={styles.section}>
        <Text style={styles.pageTitle}>My Shopping Cart</Text>

        {cart.length === 0 ? (
          <View style={styles.emptyCart}>
            <Text style={styles.emptyCartIcon}>🛒</Text>
            <Text style={styles.emptyCartTitle}>Your cart is empty</Text>
            <Text style={styles.emptyText}>
              Add products to start shopping.
            </Text>
            <Pressable
              style={styles.retryButton}
              onPress={() => setActiveTab('Home')}
            >
              <Text style={styles.retryText}>Continue Shopping</Text>
            </Pressable>
          </View>
        ) : (
          <>
            {cart.map((item) => (
              <View style={styles.cartItem} key={item.id}>
                <View style={styles.cartProductImage}>
                  {item.image_url ? (
                    <Image
                      source={{ uri: item.image_url }}
                      style={styles.cartPhoto}
                      resizeMode="contain"
                    />
                  ) : (
                    <Text style={styles.cartEmoji}>
                      {getProductIcon(item.category)}
                    </Text>
                  )}
                </View>

                <View style={styles.cartDetails}>
                  <Text style={styles.cartProductName}>{item.name}</Text>
                  <Text style={styles.cartPrice}>
                    {formatPrice(item.price, item.unit)}
                  </Text>

                  <View style={styles.quantityRow}>
                    <Pressable
                      style={styles.quantityButton}
                      onPress={() => updateQuantity(item.id, -1)}
                    >
                      <Text style={styles.quantityText}>−</Text>
                    </Pressable>

                    <Text style={styles.quantityNumber}>
                      {item.quantity}
                    </Text>

                    <Pressable
                      style={styles.quantityButton}
                      onPress={() => updateQuantity(item.id, 1)}
                    >
                      <Text style={styles.quantityText}>+</Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            ))}

            <View style={styles.totalBox}>
              <Text style={styles.totalLabel}>Estimated Total</Text>
              <Text style={styles.totalPrice}>
                {cart.some(
                  (item) =>
                    item.price === null ||
                    item.price === undefined ||
                    Number(item.price) <= 0
                )
                  ? 'Price confirmation required'
                  : `₹${cartTotal.toLocaleString('en-IN')}`}
              </Text>
              <Text style={styles.totalNote}>
                Final price and delivery charges will be confirmed by the shop.
              </Text>
            </View>

            <Pressable
              style={styles.checkoutButton}
              onPress={() =>
                Alert.alert(
                  'Cart ready',
                  'Your cart is ready. We will set up order placement in the next step.'
                )
              }
            >
              <Text style={styles.checkoutText}>CONTINUE TO CHECKOUT</Text>
            </Pressable>
          </>
        )}
      </View>
    );
  }

  function renderAccount() {
    return (
      <View style={styles.section}>
        <Text style={styles.pageTitle}>My Account</Text>
        <View style={styles.accountCard}>
          <Text style={styles.accountIcon}>👤</Text>
          <Text style={styles.accountTitle}>Welcome to Sai Cement</Text>
          <Text style={styles.accountDescription}>
            Shop construction materials from your trusted store in Bundu,
            Jharkhand.
          </Text>
          <Text style={styles.accountNote}>
            Customer login and order history will be added next.
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1455A0" />

      <View style={styles.header}>
        <View style={styles.topRow}>
          <View>
            <Text style={styles.logo}>SAI CEMENT & HARDWARE</Text>
            <Text style={styles.location}>📍 Bundu, Jharkhand</Text>
          </View>

          <Pressable
            style={styles.cartIcon}
            onPress={() => setActiveTab('Cart')}
          >
            <Text style={styles.cartText}>🛒 {cartCount}</Text>
          </Pressable>
        </View>

        <View style={styles.searchBox}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Search cement, steel, hardware..."
            placeholderTextColor="#777"
            value={search}
            onChangeText={setSearch}
          />
        </View>
      </View>

      <ScrollView
        style={styles.mainScroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {activeTab === 'Home' && renderHome()}
        {activeTab === 'Cart' && renderCart()}
        {activeTab === 'Account' && renderAccount()}

        <View style={styles.footer}>
          <Text style={styles.footerTitle}>SAI CEMENT & HARDWARE</Text>
          <Text style={styles.footerText}>
            Your trusted construction partner in Bundu.
          </Text>
        </View>
      </ScrollView>

      <View style={styles.bottomNav}>
        <Pressable
          style={styles.navItem}
          onPress={() => setActiveTab('Home')}
        >
          <Text style={styles.navIcon}>🏠</Text>
          <Text style={activeTab === 'Home' ? styles.navActive : styles.navText}>
            Home
          </Text>
        </Pressable>

        <Pressable
          style={styles.navItem}
          onPress={() => {
            setActiveTab('Home');
            setSelectedCategory('All');
          }}
        >
          <Text style={styles.navIcon}>📂</Text>
          <Text style={styles.navText}>Categories</Text>
        </Pressable>

        <Pressable
          style={styles.navItem}
          onPress={() => setActiveTab('Cart')}
        >
          <Text style={styles.navIcon}>🛒</Text>
          <Text style={activeTab === 'Cart' ? styles.navActive : styles.navText}>
            Cart ({cartCount})
          </Text>
        </Pressable>

        <Pressable
          style={styles.navItem}
          onPress={() => setActiveTab('Account')}
        >
          <Text style={styles.navIcon}>👤</Text>
          <Text
            style={activeTab === 'Account' ? styles.navActive : styles.navText}
          >
            Account
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F5F9',
  },
  header: {
    backgroundColor: '#1455A0',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 14,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  logo: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
  },
  location: {
    color: '#DCEBFF',
    fontSize: 11,
    marginTop: 5,
  },
  cartIcon: {
    backgroundColor: '#FFFFFF',
    borderRadius: 9,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  cartText: {
    color: '#1455A0',
    fontWeight: '800',
    fontSize: 13,
  },
  searchBox: {
    backgroundColor: '#FFFFFF',
    height: 43,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  searchIcon: {
    fontSize: 16,
    marginRight: 9,
  },
  searchInput: {
    flex: 1,
    fontSize: 12,
    color: '#222222',
  },
  mainScroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 12,
  },
  banner: {
    backgroundColor: '#173B60',
    margin: 13,
    padding: 19,
    borderRadius: 12,
    minHeight: 150,
    overflow: 'hidden',
  },
  bannerSmall: {
    color: '#F8C847',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  bannerTitle: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '900',
    marginTop: 8,
    lineHeight: 29,
  },
  bannerSub: {
    color: '#D6E2EF',
    fontSize: 10,
    marginTop: 8,
  },
  bannerEmoji: {
    position: 'absolute',
    right: 12,
    bottom: 16,
    fontSize: 50,
  },
  section: {
    paddingHorizontal: 14,
    marginTop: 12,
  },
  sectionTitle: {
    color: '#172B3A',
    fontSize: 17,
    fontWeight: '900',
    marginBottom: 13,
  },
  pageTitle: {
    fontSize: 20,
    color: '#172B3A',
    fontWeight: '900',
    marginBottom: 17,
  },
  category: {
    width: 88,
    height: 82,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    marginRight: 9,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E7EAF0',
  },
  activeCategory: {
    backgroundColor: '#1455A0',
    borderColor: '#1455A0',
  },
  categoryIcon: {
    fontSize: 24,
    marginBottom: 6,
  },
  categoryName: {
    fontSize: 10,
    fontWeight: '700',
    color: '#344054',
  },
  activeCategoryText: {
    color: '#FFFFFF',
  },
  headingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  productCount: {
    color: '#75818C',
    fontSize: 10,
    marginBottom: 13,
  },
  productGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  productCard: {
    width: '48.5%',
    backgroundColor: '#FFFFFF',
    borderRadius: 11,
    padding: 9,
    marginBottom: 11,
    borderWidth: 1,
    borderColor: '#E9EDF2',
  },
  productImage: {
    height: 105,
    backgroundColor: '#F2F5F8',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 9,
    overflow: 'hidden',
  },
  productPhoto: {
    width: '100%',
    height: '100%',
  },
  productEmoji: {
    fontSize: 43,
  },
  productBrand: {
    fontSize: 10,
    color: '#75818C',
    marginBottom: 4,
  },
  productName: {
    fontSize: 12,
    color: '#172B3A',
    fontWeight: '800',
    minHeight: 32,
  },
  productPrice: {
    color: '#1455A0',
    fontWeight: '800',
    fontSize: 11,
    marginTop: 6,
    marginBottom: 9,
  },
  addButton: {
    backgroundColor: '#F8C847',
    paddingVertical: 10,
    borderRadius: 7,
    alignItems: 'center',
  },
  addButtonText: {
    color: '#172B3A',
    fontSize: 10,
    fontWeight: '900',
  },
  outOfStock: {
    color: '#D93025',
    fontSize: 11,
    fontWeight: '800',
    paddingVertical: 8,
    textAlign: 'center',
  },
  loader: {
    marginVertical: 35,
  },
  messageBox: {
    backgroundColor: '#FFFFFF',
    padding: 18,
    borderRadius: 10,
    alignItems: 'center',
  },
  errorText: {
    color: '#D93025',
    fontSize: 12,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: '#1455A0',
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 7,
    marginTop: 13,
  },
  retryText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  emptyText: {
    textAlign: 'center',
    color: '#75818C',
    padding: 20,
    fontSize: 12,
  },
  emptyCart: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 25,
    alignItems: 'center',
  },
  emptyCartIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  emptyCartTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: '#172B3A',
  },
  cartItem: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    padding: 11,
    borderRadius: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E9EDF2',
  },
  cartProductImage: {
    width: 88,
    height: 88,
    backgroundColor: '#F2F5F8',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  cartPhoto: {
    width: '100%',
    height: '100%',
  },
  cartEmoji: {
    fontSize: 34,
  },
  cartDetails: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'center',
  },
  cartProductName: {
    fontSize: 13,
    fontWeight: '800',
    color: '#172B3A',
  },
  cartPrice: {
    color: '#1455A0',
    fontWeight: '800',
    fontSize: 11,
    marginTop: 5,
  },
  quantityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 9,
  },
  quantityButton: {
    width: 29,
    height: 27,
    backgroundColor: '#EAF1FA',
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quantityText: {
    color: '#1455A0',
    fontWeight: '900',
    fontSize: 17,
  },
  quantityNumber: {
    color: '#172B3A',
    fontWeight: '800',
    marginHorizontal: 13,
    fontSize: 13,
  },
  totalBox: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 10,
    marginTop: 8,
  },
  totalLabel: {
    color: '#75818C',
    fontSize: 12,
  },
  totalPrice: {
    color: '#1455A0',
    fontSize: 19,
    fontWeight: '900',
    marginTop: 5,
  },
  totalNote: {
    color: '#75818C',
    fontSize: 10,
    marginTop: 8,
  },
  checkoutButton: {
    backgroundColor: '#F8C847',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 13,
  },
  checkoutText: {
    color: '#172B3A',
    fontWeight: '900',
    fontSize: 12,
  },
  accountCard: {
    backgroundColor: '#FFFFFF',
    padding: 22,
    borderRadius: 12,
    alignItems: 'center',
  },
  accountIcon: {
    fontSize: 45,
  },
  accountTitle: {
    color: '#172B3A',
    fontSize: 17,
    fontWeight: '900',
    marginTop: 12,
  },
  accountDescription: {
    textAlign: 'center',
    color: '#75818C',
    fontSize: 12,
    lineHeight: 19,
    marginTop: 9,
  },
  accountNote: {
    textAlign: 'center',
    color: '#1455A0',
    fontSize: 11,
    marginTop: 15,
  },
  footer: {
    backgroundColor: '#172B3A',
    marginTop: 22,
    padding: 21,
    alignItems: 'center',
  },
  footerTitle: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 13,
  },
  footerText: {
    color: '#CFD8E3',
    fontSize: 10,
    marginTop: 7,
  },
  bottomNav: {
    height: 62,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E6EAF0',
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  navItem: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  navIcon: {
    fontSize: 18,
    marginBottom: 3,
  },
  navActive: {
    fontSize: 10,
    fontWeight: '900',
    color: '#1455A0',
  },
  navText: {
    fontSize: 10,
    color: '#75818C',
  },
});
