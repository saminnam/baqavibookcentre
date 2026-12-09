import { createContext, useState, useEffect, useMemo, useCallback, useContext } from "react";
import axiosInstance from "../api/axiosInstance";

import { toast } from "react-toastify";

import { AuthContext } from "./AuthContext";
import { confirmDelete } from "../utils/confirmDialog";

export const StoreContext = createContext(null);

const StoreContextProvider = (props) => {
  const { user } = useContext(AuthContext);

  // 🟢 Data States
  const [products, setProducts] = useState([]); // Replaces static product_list
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // UI & Cart States
  const [menuOpen, setMenuOpen] = useState(false);
  const [showFilter, setShowFilter] = useState(false);
  const [cartItems, setCartItems] = useState({});

  // Filters & Sorting States
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [sortOrder, setSortOrder] = useState("");
  const [priceRange, setPriceRange] = useState([0, 10000]); // Set a high default
  const [filterSearch, setFilterSearch] = useState("");
  const [minStarRating, setMinStarRating] = useState(0);


  // 1️⃣ FETCH DATA FROM API (with pagination support)
  const fetchProducts = async () => {
    try {
      setLoading(true);
      // Fetch the full catalog once — filtering/search/sort run client-side
      const response = await axiosInstance.get("/products", {
        params: { limit: "all" },
      });
      // Handle both old format (array) and new format (object with products key)
      const productsData = response.data.products || response.data;
      // Ensure productsData is an array
      const productsArray = Array.isArray(productsData) ? productsData : [];
      setProducts(productsArray);
      
      // Auto-adjust price range based on actual data
      if (productsArray.length > 0) {
        const maxPrice = Math.max(...productsArray.map(p => p.price));
        setPriceRange([0, maxPrice]);
      }
    } catch (error) {
      console.error("Failed to fetch products:", error);
      toast.error("Could not load products.");
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await axiosInstance.get("/categories");
      const categoriesData = response.data.categories || response.data || [];

      if (Array.isArray(categoriesData) && categoriesData.length > 0) {
        // Sort categories by order field
        const sortedCategories = categoriesData.sort((a, b) => (a.order || 0) - (b.order || 0));

        // Filter out categories that have no products
        const categoriesWithProducts = sortedCategories.filter(cat => {
          const catName = typeof cat === 'object' ? cat.name : cat;
          return products.some(p => p.category === catName);
        });

        setCategories(categoriesWithProducts);
      } else {
        // Fallback: only include categories that have products
        const categoriesWithProducts = [...new Set(products.map((product) => product.category).filter(Boolean))];
        setCategories(categoriesWithProducts);
      }
    } catch (error) {
      console.error("Failed to fetch categories:", error);
      // Fallback: only include categories that have products
      const categoriesWithProducts = [...new Set(products.map((product) => product.category).filter(Boolean))];
      setCategories(categoriesWithProducts);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [products]);

  // 2️⃣ CART LOGIC - Sync with backend for logged-in users
  const fetchCart = async () => {
    if (!user) return;
    try {
      const response = await axiosInstance.get("/cart");
      const items = {};
      if (response.data && response.data.items) {
        response.data.items.forEach((item) => {
          items[item.productId._id] = item.quantity;
        });
      }
      setCartItems(items);
      localStorage.setItem("cartItems", JSON.stringify(items));
    } catch (error) {
      console.error("Failed to fetch cart:", error);
    }
  };

  const saveCartToBackend = useCallback(async (items) => {
    if (!user) return;
    try {
      const itemsArray = Object.keys(items).map((productId) => ({
        productId,
        quantity: items[productId],
      }));
      await axiosInstance.post("/cart", { items: itemsArray });
    } catch (error) {
      console.error("Failed to save cart:", error);
    }
  }, [user]);

  useEffect(() => {
    const savedCart = localStorage.getItem("cartItems");
    if (savedCart) setCartItems(JSON.parse(savedCart));
  }, []);

  useEffect(() => {
    if (user) fetchCart();
  }, [user]);

  const addToCart = useCallback((product) => {
    setCartItems((prev) => {
      const updated = { ...prev, [product._id]: (prev[product._id] || 0) + 1 };
      localStorage.setItem("cartItems", JSON.stringify(updated));
      saveCartToBackend(updated);
      return updated;
    });
    toast.success(`${product.name} added to cart!`, { autoClose: 2000 });
  }, [saveCartToBackend]);

  const removeFromCart = useCallback((product, removeAll = false) => {
    const id = product._id;
    setCartItems((prev) => {
      let updated = { ...prev };
      if (removeAll) { delete updated[id]; }
      else {
        updated[id] = Math.max((updated[id] || 0) - 1, 0);
        if (updated[id] === 0) delete updated[id];
      }
      localStorage.setItem("cartItems", JSON.stringify(updated));
      saveCartToBackend(updated);
      return updated;
    });
    toast.error(`${product.name} removed!`);
  }, [saveCartToBackend]);

  const clearCart = useCallback(async () => {
    const ok = await confirmDelete("Are you sure you want to clear the entire cart?");
    if (!ok) return;
    const updated = {};
    setCartItems(updated);
    localStorage.removeItem("cartItems");
    saveCartToBackend(updated);
    toast.info("Cart cleared");
  }, [saveCartToBackend]);

  const getTotalCartAmount = useCallback(() => {
    let total = 0;
    for (const id in cartItems) {
      const product = products.find((p) => p._id === id);
      if (product) total += product.price * cartItems[id];
    }
    return total;
  }, [cartItems, products]);

  // Memoize category order map for performance
  const categoryOrderMap = useMemo(() => {
    if (!Array.isArray(categories) || categories.length === 0) return {};
    return categories.reduce((acc, cat, index) => {
      const catName = typeof cat === 'object' ? cat.name : cat;
      acc[catName] = index;
      return acc;
    }, {});
  }, [categories]);

  // 3️⃣ FILTERING & SEARCHING (Client-side)
  const filteredProducts = useMemo(() => {
    let filtered = [...products];

    if (selectedCategory !== "All") {
      filtered = filtered.filter((p) => p.category === selectedCategory);
    }

    filtered = filtered.filter(
      (p) => p.price >= priceRange[0] && p.price <= priceRange[1]
    );

    // ⭐ Filter by minimum star rating
    filtered = filtered.filter((p) => (Number(p.rating) || 0) >= minStarRating);

    // ✅ Header search (Navbar/MobileSearchBar)
    // If filterSearch is empty, do not filter by name.
    const searchTerm = (filterSearch || "").trim();
    if (searchTerm !== "") {
      const searchTermNoSpace = searchTerm.toLowerCase().replace(/\s+/g, "");
      filtered = filtered.filter((p) => {
        const productNameNoSpace = (p.name || "")
          .toLowerCase()
          .replace(/\s+/g, "");
        const categoryNoSpace = (p.category || "")
          .toLowerCase()
          .replace(/\s+/g, "");
        const authorNoSpace = (p.author || "")
          .toLowerCase()
          .replace(/\s+/g, "");

        return productNameNoSpace.includes(searchTermNoSpace) ||
               categoryNoSpace.includes(searchTermNoSpace) ||
               authorNoSpace.includes(searchTermNoSpace);
      });
    }

    // Sort by category order if no specific category is selected
    if (selectedCategory === "All" && Object.keys(categoryOrderMap).length > 0) {
      filtered.sort((a, b) => {
        const orderA = categoryOrderMap[a.category] ?? 999;
        const orderB = categoryOrderMap[b.category] ?? 999;
        return orderA - orderB;
      });
    }

    if (sortOrder === "low-to-high") {
      filtered.sort((a, b) => a.price - b.price);
    } else if (sortOrder === "high-to-low") {
      filtered.sort((a, b) => b.price - a.price);
    }

    return filtered;
  }, [products, selectedCategory, priceRange, sortOrder, minStarRating, filterSearch, categoryOrderMap]);



  const categoryOptions = useMemo(
    () => ["All", ...new Set(categories.map(cat => typeof cat === 'object' ? cat.name : cat))],
    [categories]
  );

  // Memoize so consumers only re-render when an actual value changes
  const contextValue = useMemo(() => ({
    menuOpen, setMenuOpen,
    showFilter, setShowFilter,
    products,
    product_list: products, // Kept key name 'product_list' so your components don't break
    filteredProducts,
    categories: categories, // Pass full category objects with image data
    categoryOptions, // Also provide the string-only version for components that need it
    clearCart,
    cartItems,
    addToCart,
    removeFromCart,
    getTotalCartAmount,
    selectedCategory, setSelectedCategory,
    sortOrder, setSortOrder,
    priceRange, setPriceRange,
    filterSearch, setFilterSearch,
    minStarRating, setMinStarRating,
    loading, setLoading,
  }), [
    menuOpen, showFilter, products, filteredProducts, categories, categoryOptions,
    cartItems, selectedCategory, sortOrder, priceRange, filterSearch,
    minStarRating, loading,
    clearCart, addToCart, removeFromCart, getTotalCartAmount,
  ]);


  return (
    <StoreContext.Provider value={contextValue}>
      {props.children}
    </StoreContext.Provider>
  );
};

export default StoreContextProvider;