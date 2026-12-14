import Swal from 'sweetalert2';

const neo = {
  customClass: {
    popup: 'neo-swal-popup',
    title: 'neo-swal-title',
    htmlContainer: 'neo-swal-html',
    confirmButton: 'neo-swal-confirm',
    cancelButton: 'neo-swal-cancel',
    actions: 'neo-swal-actions',
    icon: 'neo-swal-icon',
  },
  buttonsStyling: false,
  showClass: { popup: 'neo-swal-show' },
  hideClass: { popup: 'neo-swal-hide' },
};

export function showError(title: string, text?: string) {
  return Swal.fire({ ...neo, icon: 'error', title, text, confirmButtonText: 'OK' });
}

export function showSuccess(title: string, text?: string) {
  return Swal.fire({ ...neo, icon: 'success', title, text, confirmButtonText: 'OK' });
}

export async function showConfirm(
  title: string,
  text: string,
  confirmText = 'Ya',
  cancelText = 'Batal'
): Promise<boolean> {
  const result = await Swal.fire({
    ...neo,
    icon: 'warning',
    title,
    text,
    showCancelButton: true,
    confirmButtonText: confirmText,
    cancelButtonText: cancelText,
    reverseButtons: true,
  });
  return result.isConfirmed;
}
