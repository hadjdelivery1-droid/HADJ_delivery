import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Eye, EyeOff, Loader2, Lock, Mail, Phone, User } from 'lucide-react';
import { useAuthStore } from '../stores/authStore';
import {
  validateEmail,
  validateName,
  validatePassword,
  validatePhone,
} from '../utils/validators';

interface LoginPageProps {
  onSuccess: () => void;
}

export function LoginPage({ onSuccess }: LoginPageProps) {
  const { login, register } = useAuthStore();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [obscurePassword, setObscurePassword] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | null>>({});
  const [showPhoneConfirm, setShowPhoneConfirm] = useState(false);

  const toggleMode = () => {
    setIsLogin((prev) => !prev);
    setErrorMessage(null);
    setFieldErrors({});
  };

  const validateAll = (): boolean => {
    const errors: Record<string, string | null> = {
      email: validateEmail(email),
      password: validatePassword(isLogin, password),
      name: isLogin ? null : validateName(name),
      phone: isLogin ? null : validatePhone(phone),
    };
    setFieldErrors(errors);
    return Object.values(errors).every((e) => e === null);
  };

  const performAuth = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      if (isLogin) {
        await login(email.trim(), password);
      } else {
        await register({
          email: email.trim(),
          password,
          name: name.trim(),
          phoneNumber: phone.trim(),
        });
      }
      onSuccess();
    } catch (e) {
      setErrorMessage(
        e instanceof Error ? e.message : 'حدث خطأ أثناء تسجيل الدخول',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    if (!validateAll()) return;
    if (!isLogin) {
      setShowPhoneConfirm(true);
    } else {
      void performAuth();
    }
  };

  return (
    <div
      dir="rtl"
      className="pt-safe pb-safe flex h-full w-full items-center justify-center overflow-y-auto bg-white p-6"
    >
      <motion.div
        key={isLogin ? 'login' : 'signup'}
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="w-full max-w-[440px] rounded-[24px] bg-white p-6 sm:p-8"
      >
        <form onSubmit={handleSubmit} noValidate className="flex flex-col items-center">
          {/* Logo */}
          <div className="flex h-[70px] w-[70px] items-center justify-center overflow-hidden rounded-[16px] bg-[#FF7F00]">
            <img
              src="/images/H_logo.png"
              alt="HADJ DELIVERY"
              className="h-full w-full object-contain"
            />
          </div>

          <h1 className="mt-6 text-[28px] font-bold text-black">
            {isLogin ? 'مرحباً بعودتك' : 'إنشاء حساب'}
          </h1>
          <p className="mt-2 text-[16px] text-[#757575]">
            {isLogin ? 'سجل الدخول بالإيميل' : 'سجل لتبدأ رحلتك'}
          </p>

          {/* Fields */}
          <div className="mt-10 flex w-full flex-col gap-5">
            {!isLogin && (
              <>
                <FormField
                  label="الاسم الكامل"
                  value={name}
                  onChange={setName}
                  icon={<User className="h-5 w-5 text-[#757575]" />}
                  error={fieldErrors.name}
                  placeholder="مثال: أمين بن علي"
                />
                <FormField
                  label="رقم الهاتف"
                  type="tel"
                  dir="ltr"
                  value={phone}
                  onChange={setPhone}
                  icon={<Phone className="h-5 w-5 text-[#757575]" />}
                  error={fieldErrors.phone}
                  placeholder="0551234567"
                />
              </>
            )}

            <FormField
              label="البريد الإلكتروني"
              type="email"
              dir="ltr"
              value={email}
              onChange={setEmail}
              icon={<Mail className="h-5 w-5 text-[#757575]" />}
              error={fieldErrors.email}
              placeholder="amine@hadjdelivery.dz"
            />

            <FormField
              label="كلمة المرور"
              type={obscurePassword ? 'password' : 'text'}
              dir="ltr"
              value={password}
              onChange={setPassword}
              icon={<Lock className="h-5 w-5 text-[#757575]" />}
              error={fieldErrors.password}
              placeholder="••••••••"
              suffix={
                <button
                  type="button"
                  onClick={() => setObscurePassword((p) => !p)}
                  className="p-1 text-[#757575] transition hover:text-black"
                  aria-label="إظهار أو إخفاء كلمة المرور"
                >
                  {obscurePassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              }
            />
          </div>

          {/* Demo hint */}
          <p className="mt-3 w-full text-center text-[12px] text-[#757575]">
            وضع التجربة المحلي: أدخل أي بريد إلكتروني صحيح وكلمة مرور من 8 أحرف على الأقل
          </p>

          {/* Error banner */}
          {errorMessage && (
            <div className="mt-3 w-full rounded-[12px] border border-red-200 bg-red-50 p-3 text-center text-[14px] text-red-700">
              {errorMessage}
            </div>
          )}

          {/* Submit button */}
          <div className="mt-7 w-full">
            {isSubmitting ? (
              <div className="flex h-[54px] items-center justify-center">
                <Loader2 className="h-7 w-7 animate-spin text-[#FF7F00]" />
              </div>
            ) : (
              <button
                type="submit"
                className="h-[54px] w-full rounded-[28px] bg-[#FF7F00] text-[16px] font-semibold text-black shadow-sm transition active:scale-[0.98]"
              >
                {isLogin ? 'تسجيل الدخول' : 'إنشاء حساب'}
              </button>
            )}
          </div>

          {/* LoginToggle */}
          <button
            type="button"
            onClick={toggleMode}
            className="mt-5 text-[15px] text-[#757575]"
          >
            {isLogin ? 'ليس لديك حساب؟ ' : 'لديك حساب بالفعل؟ '}
            <span className="font-bold text-[#FF7F00]">
              {isLogin ? 'سجل الآن' : 'سجل الدخول'}
            </span>
          </button>
        </form>
      </motion.div>

      {/* PhoneConfirmationDialog */}
      <AnimatePresence>
        {showPhoneConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50 p-6"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-[340px] rounded-[24px] border-2 border-[#FF7F00] bg-white p-6 text-center shadow-xl"
            >
              <h2 className="text-[22px] font-bold text-black">تأكيد رقم الهاتف</h2>
              <p className="mt-4 text-[16px] text-black">
                هل أنت متأكد من رقم الهاتف؟
              </p>
              <div className="mt-4 inline-block rounded-[12px] border border-[#FF7F00]/30 bg-[#FFF3E0] px-6 py-3">
                <span
                  dir="ltr"
                  className="inline-block text-[18px] font-bold text-[#FF7F00]"
                >
                  {phone}
                </span>
              </div>
              <div className="mt-6 flex gap-4">
                <button
                  type="button"
                  onClick={() => setShowPhoneConfirm(false)}
                  className="flex-1 rounded-[12px] py-3.5 text-[16px] font-bold text-[#757575] transition hover:bg-gray-100"
                >
                  لا
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowPhoneConfirm(false);
                    void performAuth();
                  }}
                  className="flex-1 rounded-[12px] bg-[#FF7F00] py-3.5 text-[16px] font-bold text-black transition active:scale-[0.97]"
                >
                  نعم
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface FormFieldProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
  icon: React.ReactNode;
  suffix?: React.ReactNode;
  error?: string | null;
  type?: string;
  dir?: 'ltr' | 'rtl';
  placeholder?: string;
}

function FormField({
  label,
  value,
  onChange,
  icon,
  suffix,
  error,
  type = 'text',
  dir = 'rtl',
  placeholder,
}: FormFieldProps) {
  return (
    <div className="flex w-full flex-col gap-1.5">
      <label className="text-right text-[14px] font-medium text-[#757575]">
        {label}
      </label>
      <div
        dir="ltr"
        className={`flex h-[54px] items-center gap-3 rounded-[12px] border px-4 transition-colors ${
          error
            ? 'border-red-500'
            : 'border-[#757575]/70 focus-within:border-[#FF7F00] focus-within:ring-1 focus-within:ring-[#FF7F00]'
        }`}
      >
        <span className="shrink-0">{icon}</span>
        <input
          type={type}
          dir={dir}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="h-full min-w-0 flex-1 bg-transparent text-[16px] text-black outline-none placeholder:text-[#757575]/50"
        />
        {suffix && <span className="shrink-0">{suffix}</span>}
      </div>
      {error && (
        <p className="text-right text-[12px] font-bold text-red-600">{error}</p>
      )}
    </div>
  );
}
