import { useEffect, useState } from "react";
import { AlertTriangle, X } from "lucide-react";

// Global host for promise-based confirm dialogs (see utils/confirmDialog.js).
// Styled to match the site's modal design (same pattern as PolicyPopup).
const ConfirmDialogHost = () => {
  const [dialog, setDialog] = useState(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const handler = (e) => {
      setDialog(e.detail);
      setVisible(false);
      requestAnimationFrame(() => setVisible(true));
    };
    window.addEventListener("app:confirm", handler);
    return () => window.removeEventListener("app:confirm", handler);
  }, []);

  const close = (result) => {
    setVisible(false);
    setTimeout(() => {
      dialog?.resolve(result);
      setDialog(null);
    }, 200);
  };

  if (!dialog) return null;

  const { title, message, confirmText, cancelText, danger } = dialog;

  return (
    <div
      className={`fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 transition-opacity duration-200 ${
        visible ? "opacity-100" : "opacity-0"
      }`}
      onClick={() => close(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-sm bg-white rounded-2xl shadow-2xl overflow-hidden transform transition-all duration-200 ${
          visible ? "scale-100 opacity-100" : "scale-95 opacity-0"
        }`}
      >
        <div className="flex items-start gap-4 p-6">
          <div
            className={`shrink-0 w-11 h-11 rounded-full flex items-center justify-center ${
              danger ? "bg-red-100 text-red-500" : "bg-yellow-100 text-yellow-600"
            }`}
          >
            <AlertTriangle size={22} />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-lg font-bold text-gray-800">{title}</h3>
            {message && (
              <p className="text-sm text-gray-500 mt-1 leading-relaxed">{message}</p>
            )}
          </div>
          <button
            onClick={() => close(false)}
            className="shrink-0 p-1.5 rounded-full hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex gap-3 px-6 pb-6">
          <button
            onClick={() => close(false)}
            className="flex-1 py-2.5 rounded-xl border border-gray-300 text-sm font-semibold text-gray-600 hover:bg-gray-50 transition-colors"
          >
            {cancelText}
          </button>
          <button
            onClick={() => close(true)}
            className={`flex-1 py-2.5 rounded-xl text-sm font-semibold text-white transition-colors ${
              danger
                ? "bg-red-500 hover:bg-red-600"
                : "bg-[#E5B236] hover:bg-[#d4a12f]"
            }`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmDialogHost;
