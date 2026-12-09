import { useParams, Link } from "react-router-dom";
import { useContext, useEffect, useState } from "react";
import { StoreContext } from "../../context/StoreContext";
import "swiper/css";
import "swiper/css/navigation";
import { ShoppingCart } from "lucide-react";
import RelatedProducts from "../../components/RelatedProducts";
import GlobalHero from "../../components/GlobalHero";
import ShareButton from "../../components/ShareButton";
import { cdnImg } from "../../utils/cloudinary";

const ProductDetail = () => {
  const { slug } = useParams();
  const { product_list, addToCart } = useContext(StoreContext);
  const product = product_list.find((p) => p.slug === slug);
  const [selectedImg, setSelectedImg] = useState(product?.images?.[0]);
  const [isDescExpanded, setIsDescExpanded] = useState(false);

  // ✅ Reset selected image when changing product (related products click)
  useEffect(() => {
    setSelectedImg(product?.images?.[0]);
  }, [product]);

  // ✅ Set the product name in the browser tab
  useEffect(() => {
    if (product?.name) {
      document.title = `${product.name} | Baqavi Book Centre`;
    }
  }, [product]);

  // Description truncation logic
  const DESCRIPTION_LIMIT = 150;
  const description = product?.desc || "";
  const shouldTruncate = description.length > DESCRIPTION_LIMIT;
  const displayDescription = isDescExpanded || !shouldTruncate
    ? description
    : description.slice(0, DESCRIPTION_LIMIT) + "...";

  if (!product)
    return <div className="text-center mt-10">Product not found</div>;

  const productUrl = `${window.location.origin}/product/${product.slug}`;

  return (
    <>
      <GlobalHero title={"🛍️ Product Details"} />
      <div className="container mx-auto px-4 py-10">
        {/* Product Detail Section */}
        <div className="flex flex-col md:flex-row gap-8 mx-auto max-w-7xl">
          {/* Left - Gallery */}
          <div className="flex md:flex-row flex-col-reverse gap-6 w-full">
            <div className="flex md:flex-col gap-3 md:w-24">
              {product.images?.map((img, index) => (
                <img
                  key={index}
                  src={cdnImg(img, 200)}
                  alt="thumbnail"
                  loading="lazy"
                  decoding="async"
                  onClick={() => setSelectedImg(img)}
                  className={`w-20 h-20 object-cover rounded-md border-2 cursor-pointer ${
                    selectedImg === img
                      ? "border-[#E5B236] shadow-md"
                      : "border-gray-300"
                  }`}
                />
              ))}
            </div>

            <div className="flex-1">
              <div className="relative rounded-lg overflow-hidden">
                <img
                  src={cdnImg(selectedImg, 1200)}
                  alt={product.name}
                  fetchPriority="high"
                  decoding="async"
                  className={`w-full rounded-lg object-contain transition ${
                    product?.status === "inactive"
                      ? "blur-[2px] opacity-70 scale-[1.02]"
                      : ""
                  }`}
                />

                {product?.status === "inactive" && (
                  <div className="absolute inset-0 bg-slate-900/20 flex items-center justify-center">
                    <span className="rounded bg-red-400/75 px-3 py-2 text-[10px] md:text-xs font-bold text-white backdrop-blur">
                      Currently not available
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right - Details */}
          <div className="w-full space-y-4">
            <h2 className="text-2xl md:text-3xl font-semibold">
              {product.name}
            </h2>
            <div>
              <p className="text-gray-500 text-justify">{displayDescription}</p>
              {shouldTruncate && (
                <button
                  onClick={() => setIsDescExpanded(!isDescExpanded)}
                  className="text-[#E5B236] cursor-pointer font-semibold hover:text-[#c9962a] transition mt-1"
                >
                  {isDescExpanded ? "Read Less" : "Read More"}
                </button>
              )}
              
              {/* Display multiple descriptions */}
              {product.descriptions && product.descriptions.length > 0 && product.descriptions.some(d => d.trim() !== "") && (
                <div className="mt-4 space-y-2">
                  {product.descriptions.filter(d => d.trim() !== "").map((desc, index) => (
                    <p key={index} className="text-gray-500 text-justify">
                      {desc}
                    </p>
                  ))}
                </div>
              )}
            </div>
            <div className="flex flex-col gap-2 my-8 p-5 bg-white border border-slate-200 rounded">
              <h5 className="font-semibold text-lg">More Details:</h5>
              <p className="text-gray-500">{product.productDetails}</p>
              <div className="space-y-2 mt-4 text-sm">
                {/* Display Author only if it exists */}
                {product.author && (
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 uppercase text-[11px] tracking-wider">
                      Brand:
                    </span>

                    <span className="text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                      {product.author}
                    </span>
                  </div>
                )}

                {/* Display Date only if it exists */}
                {product.releasedDate && (
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 uppercase text-[11px] tracking-wider">
                      Released:
                    </span>
                    <span className="text-slate-600">
                      {new Date(product.releasedDate).toLocaleDateString(
                        "en-IN",
                        {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        },
                      )}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Price */}
            <div className="flex items-center gap-3">
              <p className="text-3xl font-bold text-[#111825]">
                ₹{Number(product.price || 0).toLocaleString("en-IN")}
              </p>
              {product.mrp && (
                <>
                  <p className="text-gray-400 line-through">
                    ₹{Number(product.mrp || 0).toLocaleString("en-IN")}
                  </p>
                  <p className="text-green-600 font-semibold">
                    {Math.round(
                      ((Number(product.mrp || 0) - Number(product.price || 0)) /
                        Number(product.mrp || 1)) *
                        100,
                    )}
                    % off
                  </p>
                </>
              )}
            </div>

            {/* Add to Cart */}
            <div className="flex gap-3 pt-4 content-font">
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (product?.status !== "inactive") {
                    addToCart(product);
                  }
                  return false;
                }}
                disabled={product?.status === "inactive"}
                className={`bg-[#111825] cursor-pointer flex gap-2 items-center text-white px-5 py-2 rounded hover:bg-[#E5B236] transition ${
                  product?.status === "inactive"
                    ? "opacity-60 cursor-not-allowed hover:bg-[#111825]"
                    : ""
                }`}
              >
                <ShoppingCart size={20} />{" "}
                <span>
                  {product?.status === "inactive"
                    ? "Product not available"
                    : "Add to Cart"}
                </span>
              </button>
              <ShareButton url={productUrl} title={product.name} />
            </div>
          </div>
        </div>

        {/* 🔹 Related Products Carousel */}
        <RelatedProducts
          category={product.category}
          currentProductId={product._id}
        />
      </div>
    </>
  );
};

export default ProductDetail;
