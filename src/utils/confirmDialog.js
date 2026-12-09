// Promise-based replacement for window.confirm().
// Dispatches a window event that ConfirmDialogHost listens for.
// Usage: const ok = await confirmAction("Delete this item?");

export const confirmAction = ({
  title = "Please Confirm",
  message,
  confirmText = "Confirm",
  cancelText = "Cancel",
  danger = false,
} = {}) => {
  return new Promise((resolve) => {
    window.dispatchEvent(
      new CustomEvent("app:confirm", {
        detail: { title, message, confirmText, cancelText, danger, resolve },
      })
    );
  });
};

// Convenience wrappers
export const confirmDelete = (message, opts = {}) =>
  confirmAction({
    title: "Delete?",
    message,
    confirmText: "Delete",
    danger: true,
    ...opts,
  });
