import { useEffect, useState, useContext } from "react";
import { useProfile } from "../../context/ProfileContext";
import { StoreContext } from "../../context/StoreContext";
import { AuthContext } from "../../context/AuthContext";
import { createOrder } from "../../services/orderService";
import { validateCoupon } from "../../services/couponService";
import { toast } from "react-toastify";
import {
  User,
  Mail,
  Phone,
  MapPin,
  Building,
  Hash,
  CreditCard,
  Plus,
  Check,
  TicketPercent,
  X,
  Tag,
} from "lucide-react";
import OrderSuccessPopup from "../../modals/OrderSuccessPopup";

const CheckoutPage = () => {
  /* ---------------- CONTEXT ---------------- */
  const { profile, updateProfile } = useProfile();
  const { cartItems, product_list, clearCart } = useContext(StoreContext);
  const { user } = useContext(AuthContext);

  /* ---------------- STATE ---------------- */
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    postalCode: "",
  });

  const [errors, setErrors] = useState({});
  const [saveAddress, setSaveAddress] = useState(false);


  const [loading, setLoading] = useState(false);
  const [useSavedAddress, setUseSavedAddress] = useState(false); // Default to new address

  /* ---------------- COUPON STATE ---------------- */
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null); // { code, name, discountType, discountValue, discountAmount, freeShipping, minOrderAmount }
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState("");

  /* ---------------- PREFILL FROM PROFILE OR AUTH USER ---------------- */
  useEffect(() => {
    // Only prefill if user is authenticated and has saved address
    if (user && profile && (profile.address || profile.city || profile.postalCode)) {
      setForm({
        name: profile.name || "",
        email: profile.email || "",
        phone: profile.phone || "",
        address: profile.address || "",
        city: profile.city || "",
        postalCode: profile.postalCode || "",
      });
      setUseSavedAddress(true);
    }
  }, [profile, user]);

  /* ---------------- VALIDATION ---------------- */
  const regex = {
    name: /^[a-zA-Z.\s]{3,}$/,
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    phone: /^[6-9]\d{9}$/,
    postalCode: /^\d{6}$/,
  };

  const validateForm = () => {
    let newErrors = {};
    Object.entries(form).forEach(([key, value]) => {
      let message = "";
      switch (key) {
        case "name": if (!regex.name.test(value)) message = "Enter valid full name"; break;
        case "email": if (!regex.email.test(value)) message = "Enter valid email"; break;
        case "phone": if (!regex.phone.test(value)) message = "Enter valid 10-digit mobile"; break;
        case "address": if (value.trim().length < 5) message = "Address too short"; break;
        case "city": if (value.trim().length < 2) message = "Enter valid city"; break;
        case "postalCode": if (!regex.postalCode.test(value)) message = "Enter valid 6-digit pincode"; break;
        default: break;
      }
      if (message) newErrors[key] = message;
    });
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  /* ---------------- CART → ORDER SUMMARY (Using fetched 'products') ---------------- */
  const orderProducts = Object.keys(cartItems || {})
    .map((id) => {
      const product = product_list?.find((item) => String(item._id) === String(id));

      if (!product || cartItems[id] === 0) return null;

      return {
        ...product,
        quantity: cartItems[id],
        total: product.price * cartItems[id],
      };
    })
    .filter(Boolean);

  const totalItems = orderProducts.reduce((sum, item) => sum + item.quantity, 0);
  const totalMRP = orderProducts.reduce((sum, item) => sum + item.mrp * item.quantity, 0);
  const totalPrice = orderProducts.reduce((sum, item) => sum + item.total, 0);
  const savedAmount = totalMRP - totalPrice;
  const couponDiscount = appliedCoupon?.discountAmount || 0;
  const payableAmount = Math.max(0, totalPrice - couponDiscount);
  const totalSavings = totalMRP - payableAmount;

  /* ---------------- COUPON HANDLERS ---------------- */
  const couponPayload = () => ({
    code: couponInput.trim(),
    items: orderProducts.map((p) => ({
      productId: p._id,
      quantity: p.quantity,
      price: p.price,
    })),
    customerEmail: form.email || undefined,
    customerName: form.name || undefined,
  });

  const applyCoupon = async () => {
    if (!couponInput.trim()) {
      setCouponError("Please enter a coupon code");
      return;
    }
    if (orderProducts.length === 0) {
      setCouponError("Your cart is empty");
      return;
    }
    setCouponLoading(true);
    setCouponError("");
    try {
      const res = await validateCoupon(couponPayload());
      if (res.data.valid) {
        setAppliedCoupon({
          code: res.data.coupon.code,
          name: res.data.coupon.name,
          discountType: res.data.coupon.discountType,
          discountValue: res.data.coupon.discountValue,
          discountAmount: res.data.discountAmount,
          freeShipping: res.data.coupon.freeShipping,
          minOrderAmount: res.data.coupon.minOrderAmount,
        });
        setCouponInput("");
        toast.success(`Coupon ${res.data.coupon.code} applied! You save ₹${res.data.discountAmount}`);
      } else {
        setCouponError(res.data.message || "Invalid coupon code");
      }
    } catch (err) {
      setCouponError(err.response?.data?.message || "Could not validate coupon. Please try again.");
    } finally {
      setCouponLoading(false);
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponError("");
    setCouponInput("");
    toast.info("Coupon removed");
  };

  // Re-validate the applied coupon if the cart or email changes
  useEffect(() => {
    if (!appliedCoupon || orderProducts.length === 0) return;
    const t = setTimeout(async () => {
      try {
        const res = await validateCoupon({
          code: appliedCoupon.code,
          items: orderProducts.map((p) => ({
            productId: p._id,
            quantity: p.quantity,
            price: p.price,
          })),
          customerEmail: form.email || undefined,
        });
        if (res.data.valid) {
          setAppliedCoupon((prev) =>
            prev ? { ...prev, discountAmount: res.data.discountAmount } : prev
          );
        } else {
          setAppliedCoupon(null);
          toast.warning(`Coupon ${appliedCoupon.code} is no longer applicable: ${res.data.message}`);
        }
      } catch {
        // silently keep the coupon; server re-validates at order placement
      }
    }, 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(orderProducts.map((p) => [p._id, p.quantity])), form.email]);

  const [showOrderSuccessPopup, setShowOrderSuccessPopup] = useState(false);

  const placeOrder = async () => {
    if (!orderProducts.length) {
      toast.warning("Cart is empty");
      return;
    }
    if (!validateForm()) return;

    setLoading(true);
    try {
      // Only save address if user is authenticated
      if (saveAddress && user) {
        await updateProfile(form);
      }

      await createOrder({
        customer: { name: form.name, email: form.email, phone: form.phone },
        shippingAddress: { street: form.address, city: form.city, postalCode: form.postalCode },
        products: orderProducts.map((p) => ({
          productId: p._id,
          quantity: p.quantity,
          price: p.price,
        })),
        couponCode: appliedCoupon?.code || undefined,
      });

      setForm({ name: "", email: "", phone: "", address: "", city: "", postalCode: "" });
      setSaveAddress(false);

      // Show animated success popup first
      setShowOrderSuccessPopup(true);

      // Clear cart immediately after order is placed
      clearCart();
      setAppliedCoupon(null);
      setCouponInput("");
      setCouponError("");

    } catch (error) {

      toast.error(error.response?.data?.message || "❌ Order failed. Please try again.");
      // Coupon may have become invalid — clear it so the user can retry
      if (appliedCoupon) {
        setAppliedCoupon(null);
      }
    } finally {

      setLoading(false);
    }
  };

  const fields = [
    { key: "name", icon: User, label: "Full Name" },
    { key: "email", icon: Mail, label: "Email Address" },
    { key: "phone", icon: Phone, label: "Mobile Number" },
    { key: "address", icon: MapPin, label: "Address", textarea: true },
    { key: "city", icon: Building, label: "City" },
    { key: "postalCode", icon: Hash, label: "Postal Code" },
  ];

  return (
    <div className="min-h-screen bg-gray-100 px-4 py-12">
      {showOrderSuccessPopup && (
        <OrderSuccessPopup onClose={() => setShowOrderSuccessPopup(false)} />
      )}
      <div className="max-w-7xl mx-auto grid md:grid-cols-2 gap-10">
        {/* LEFT: FORM */}
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <div className="flex items-center gap-3 mb-6">
            <CreditCard className="text-yellow-500" />
            <h2 className="text-lg md:text-xl font-semibold content-font">Shipping Details</h2>
          </div>

          {/* Address Selection - Only show if user is authenticated and has saved address */}
          {user && profile && (profile.address || profile.city || profile.postalCode) && (
            <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <p className="font-medium text-gray-800 mb-3">Select Shipping Address:</p>
              <div className="space-y-3">
                {/* Saved Address Option */}
                <div
                  onClick={() => {
                    setUseSavedAddress(true);
                    setForm({
                      name: profile.name || "",
                      email: profile.email || "",
                      phone: profile.phone || "",
                      address: profile.address || "",
                      city: profile.city || "",
                      postalCode: profile.postalCode || "",
                    });
                  }}
                  className={`p-3 border-2 rounded-lg cursor-pointer transition ${useSavedAddress
                      ? "border-yellow-500 bg-yellow-100"
                      : "border-gray-200 hover:border-yellow-300"
                    }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="mt-1">
                      {useSavedAddress ? (
                        <Check className="text-yellow-600" size={18} />
                      ) : (
                        <div className="w-4 h-4 border-2 border-gray-300 rounded" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-gray-800">Saved Address</p>
                      <p className="text-sm text-gray-600 mt-1">
                        {profile.name}, {profile.address}, {profile.city} - {profile.postalCode}
                      </p>
                      <p className="text-sm text-gray-600">{profile.phone}</p>
                    </div>
                  </div>
                </div>

                {/* New Address Option */}
                <div
                  onClick={() => {
                    setUseSavedAddress(false);
                    setForm({
                      name: profile.name || "",
                      email: profile.email || "",
                      phone: profile.phone || "",
                      address: "",
                      city: "",
                      postalCode: "",
                    });
                  }}
                  className={`p-3 border-2 rounded-lg cursor-pointer transition ${!useSavedAddress
                      ? "border-yellow-500 bg-yellow-100"
                      : "border-gray-200 hover:border-yellow-300"
                    }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="mt-1">
                      {!useSavedAddress ? (
                        <Check className="text-yellow-600" size={18} />
                      ) : (
                        <div className="w-4 h-4 border-2 border-gray-300 rounded" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-gray-800 flex items-center gap-2">
                        <Plus size={16} /> New Address
                      </p>
                      <p className="text-sm text-gray-600 mt-1">Enter a new shipping address</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="space-y-5 grid md:grid-cols-2 gap-5">
            {fields.map(({ key, icon: Icon, label, textarea }) => (
              <div key={key}>
                <label className="text-sm font-medium text-gray-600">{label}</label>
                <div className={`mt-1 flex gap-3 border rounded-lg px-4 py-3 ${errors[key] ? "border-red-500" : "border-gray-300"}`}>
                  <Icon size={18} className="text-gray-500 mt-1" />
                  {textarea ? (
                    <textarea rows={3} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className="w-full resize-none outline-none bg-transparent" />
                  ) : (
                    <input type="text" value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className="w-full outline-none bg-transparent" />
                  )}
                </div>
                {errors[key] && <p className="text-red-500 text-xs mt-1">{errors[key]}</p>}
              </div>
            ))}

            {!useSavedAddress && user && (
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={saveAddress}
                  onChange={(e) => setSaveAddress(e.target.checked)}
                />
                <span className="text-sm">Save this address to profile for future orders</span>
              </label>
            )}

            <button onClick={placeOrder} disabled={loading} className="w-full cursor-pointer bg-yellow-500 hover:bg-yellow-600 text-white py-4 rounded-xl font-semibold transition-colors">
              {loading ? "Placing Order..." : "Place Order"}
            </button>
          </div>
        </div>

        {/* RIGHT: SUMMARY */}
        <div className="bg-white rounded-2xl shadow-xl p-8 sticky top-24 min-w-0 overflow-hidden">
          <h3 className="md:text-xl text-lg font-semibold mb-6 border-b border-gray-300 pb-6 content-font">🧾 Order Summary</h3>

          {/* COUPON SECTION */}
          <div className="mb-6">
            {appliedCoupon ? (
              <div className="flex items-center justify-between gap-3 bg-green-50 border border-green-200 rounded-xl px-4 py-3">
                <div className="flex items-center gap-2 min-w-0">
                  <Tag size={16} className="text-green-600 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-green-700 font-mono truncate">{appliedCoupon.code}</p>
                    <p className="text-[11px] text-green-600 truncate">
                      {appliedCoupon.name}
                      {appliedCoupon.freeShipping ? " • Free shipping" : ""}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-sm font-black text-green-600 whitespace-nowrap">-₹{appliedCoupon.discountAmount}</span>
                  <button
                    onClick={removeCoupon}
                    className="p-1.5 hover:bg-green-100 rounded-lg text-green-700 transition-colors shrink-0"
                    title="Remove coupon"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <div className="flex gap-2">
                  <div className="flex-1 min-w-0 flex items-center gap-2 border border-gray-300 rounded-xl px-4 py-2.5 focus-within:border-yellow-500 transition-colors">
                    <TicketPercent size={16} className="text-gray-400 shrink-0" />
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => {
                        setCouponInput(e.target.value.toUpperCase());
                        setCouponError("");
                      }}
                      onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), applyCoupon())}
                      placeholder="Enter coupon code"
                      className="w-full min-w-0 outline-none bg-transparent text-sm font-semibold uppercase tracking-wide"
                      disabled={orderProducts.length === 0 || couponLoading}
                    />
                  </div>
                  <button
                    onClick={applyCoupon}
                    disabled={couponLoading || orderProducts.length === 0}
                    className="px-5 py-2.5 shrink-0 bg-yellow-500 hover:bg-yellow-600 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl text-sm font-bold transition-colors"
                  >
                    {couponLoading ? "..." : "Apply"}
                  </button>
                </div>
                {couponError && (
                  <p className="text-red-500 text-xs mt-2 font-medium break-words">{couponError}</p>
                )}
                {!couponError && orderProducts.length > 0 && (
                  <p className="text-[11px] text-gray-400 mt-2">Have a coupon code? Apply it to get instant discount.</p>
                )}
              </div>
            )}
          </div>

          <div className="md:max-h-[40vh] h-full overflow-y-auto overflow-x-hidden pr-1">
            {orderProducts.length === 0 ? (
              <p className="text-gray-500 text-center py-4">Your cart is empty</p>
            ) : (
              orderProducts.map((item) => (
                <div key={item._id} className="flex justify-between gap-3 mb-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-[13px] md:text-sm break-words" title={item.name}>{item.name}</p>
                    <p className="text-[13px] text-gray-500">Qty: {item.quantity}</p>
                  </div>
                  <p className="font-semibold text-[#E5B236] text-[13px] md:text-sm shrink-0 whitespace-nowrap">₹{item.total}</p>
                </div>
              ))
            )}
          </div>

          <div className="pt-4 mt-4 border-t border-gray-300">
            <div className="space-y-2 font-medium">
              <div className="flex justify-between gap-3">
                <span className="min-w-0">Total Items:</span>
                <span className="shrink-0">{totalItems}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="min-w-0">Subtotal:</span>
                <span className="shrink-0">₹{totalPrice}</span>
              </div>
              <div className="flex justify-between gap-3 text-green-600">
                <span className="min-w-0">Saved Amount (MRP):</span>
                <span className="shrink-0">₹{savedAmount}</span>
              </div>
              {appliedCoupon && (
                <div className="flex justify-between gap-3 text-green-600 font-semibold">
                  <span className="min-w-0 break-words">Coupon Discount ({appliedCoupon.code}):</span>
                  <span className="shrink-0 whitespace-nowrap">-₹{appliedCoupon.discountAmount}</span>
                </div>
              )}
              <div className="flex justify-between gap-3">
                <span className="min-w-0">Shipping Charges:</span>
                <span className="text-green-600 font-semibold shrink-0">FREE</span>
              </div>
            </div>
            <div className="flex justify-between items-baseline gap-3 border-t border-gray-300 mt-4 pt-4 font-bold text-[16px]">
              <span className="min-w-0">Final Payable</span>
              <div className="text-right shrink-0">
                {couponDiscount > 0 && (
                  <span className="block text-xs text-gray-400 line-through font-medium">₹{totalPrice}</span>
                )}
                <span className="text-[#E5B236]">₹{payableAmount}</span>
              </div>
            </div>
            {totalSavings > 0 && (
              <div className="flex justify-between gap-3 mt-2 text-sm font-semibold text-green-600">
                <span className="min-w-0">Total Savings:</span>
                <span className="shrink-0">₹{totalSavings}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CheckoutPage;