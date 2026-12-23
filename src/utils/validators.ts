import { isValidLocalAlgerianPhone } from './phone';

export function validateEmail(value: string): string | null {
  if (!value.trim()) return 'الرجاء إدخال البريد الإلكتروني';
  const emailValid = /^[\w-.]+@([\w-]+\.)+[\w-]{2,4}$/.test(value.trim());
  if (!emailValid) return 'خطأ في البريد الإلكتروني';
  return null;
}

export function validatePassword(isLogin: boolean, value: string): string | null {
  if (!isLogin) {
    if (!value) return 'الرجاء إدخال كلمة المرور';
    if (value.length < 8) return 'كلمة المرور 8 أحرف على الأقل';
  } else {
    if (!value || value.length < 8) return 'كلمة المرور خاطئة';
  }
  return null;
}

export function validatePhone(value: string): string | null {
  if (!value.trim()) return 'يرجى إدخال رقم الهاتف';
  if (!isValidLocalAlgerianPhone(value)) {
    return 'رقم الهاتف يجب أن يبدأ بـ 05 أو 06 أو 07 (10 أرقام)';
  }
  return null;
}

export function validateName(value: string): string | null {
  if (!value.trim()) return 'الاسم مطلوب';
  if (value.trim().length < 3) return 'الاسم يكون 3 أحرف على الأقل';
  return null;
}

export function validateConfirmationPhone(value: string): string | null {
  if (!value.trim()) return 'رقم الهاتف مطلوب';
  if (!/^0[567]\d{8}$/.test(value.trim())) return 'رقم هاتف غير صالح';
  return null;
}
