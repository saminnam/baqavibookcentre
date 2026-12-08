import axiosInstance from "../api/axiosInstance";

export const validateCoupon = (data) => {
  return axiosInstance.post("/coupons/validate", data);
};
