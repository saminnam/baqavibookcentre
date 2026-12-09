import axios from "axios";
import { useState } from "react";
import { showToast } from "../../modals/ToastNotification";

export default function Coupon() {
  const [coupon, setCoupon] = useState("");

  const verify = async () => {
    await axios.post(
      " https://e-commerce-app-backend1.vercel.app/api/reseller/verify-coupon",
      { couponCode: coupon },
      {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`
        }
      }
    );
    showToast("Coupon verified");
  };

  return (
    <>
      <input onChange={e => setCoupon(e.target.value)} />
      <button onClick={verify}>Verify Coupon</button>
    </>
  );
}
