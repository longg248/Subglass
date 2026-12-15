import { AlertCircle, Loader2, ShieldCheck, Users } from 'lucide-react';
import { SERVICE_PRESETS } from '../data/presets';
import type { GlassTheme } from '../types/subscription';
import { ServiceBadge } from './ServiceBadge';
import { SoundToggleButton } from './SoundToggleButton';
import { ThemeToggleButton } from './ThemeToggleButton';

interface SignedOutConnectProps {
  onSignIn: () => void;
  isSigningIn: boolean;
  notice: string | null;
  theme: GlassTheme;
  onToggleTheme: () => void;
  soundEnabled: boolean;
  onToggleSound: (clientX?: number) => void;
  rememberedAccountsCount?: number;
}

export function SignedOutConnect({
  onSignIn,
  isSigningIn,
  notice,
  theme,
  onToggleTheme,
  soundEnabled,
  onToggleSound,
  rememberedAccountsCount = 0,
}: SignedOutConnectProps) {
  const showcasePresets = SERVICE_PRESETS.slice(0, 6);

  return (
    <div className="app-shell-frame relative z-10 mx-auto flex min-h-dvh w-full max-w-[480px] flex-col justify-center px-4 py-8 sm:px-5 md:min-h-[calc(100dvh-3rem)] md:rounded-[40px] md:px-7 md:py-10">
      <main className="animate-screen-in flex flex-col">
        {/* Brand Header + Spatial Sound & Dark/Light Glass Switches */}
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-semibold tracking-wide text-indigo-200/85">SubGlass</p>
          <div className="flex items-center gap-1.5">
            <SoundToggleButton enabled={soundEnabled} onToggle={onToggleSound} />
            <ThemeToggleButton theme={theme} onToggle={onToggleTheme} showLabel />
          </div>
        </div>
        <h1 className="mt-3 text-[28px] leading-[1.2] font-bold tracking-tight text-white [text-wrap:balance] sm:text-[31px]">
          Tự động phát hiện các gói bạn đang dùng
        </h1>
        <p className="mt-3 text-[14px] leading-relaxed text-white/70">
          Không cần nhập tay giá tiền hay ngày hết hạn. Đăng nhập một hoặc nhiều tài khoản Google để
          SubGlass tự động gộp hóa đơn và thông báo gia hạn từ{' '}
          <strong className="font-semibold text-white">Gmail</strong>.
        </p>

        {/* Supported Authentic Brand Logos Strip */}
        <div
          aria-label="Các dịch vụ hỗ trợ tự động nhận diện"
          className="glass-hero mt-6 rounded-[26px] p-5"
        >
          <p className="text-xs font-medium text-white/65">
            Tự động nhận diện hóa đơn từ 40+ dịch vụ phổ biến
          </p>
          <div className="mt-4 grid grid-cols-6 gap-2.5">
            {showcasePresets.map((preset) => (
              <div key={preset.key} className="flex flex-col items-center">
                <ServiceBadge
                  name={preset.name}
                  accentColor={preset.accentColor}
                  category={preset.category}
                  presetKey={preset.key}
                  size="md"
                />
              </div>
            ))}
          </div>

          <div className="mt-5 divide-y divide-white/10 border-t border-white/10 text-[13px] text-white/75">
            <p className="py-2.5">
              Tự động trích xuất tên gói, giá tiền (VND/USD) và chu kỳ gia hạn
            </p>
            <p className="py-2.5">
              Hỗ trợ đăng nhập nhiều tài khoản Google cùng lúc để gộp toàn bộ gói
            </p>
            <p className="py-2.5">
              Cảnh báo sớm gói Dùng thử và dịch vụ sắp gia hạn trong 7 ngày
            </p>
            <p className="pt-2.5">
              Tự động loại bỏ các gói đã có email xác nhận hủy đăng ký
            </p>
          </div>
        </div>

        {/* Inline Auth Notice */}
        {notice && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-2xl border border-rose-400/35 bg-rose-500/15 px-4 py-3 text-xs leading-relaxed text-rose-100"
          >
            <AlertCircle size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-rose-300" />
            <span>{notice}</span>
          </div>
        )}

        {/* Official-style Sign in with Google Button */}
        <button
          type="button"
          data-sound="pop"
          onClick={onSignIn}
          disabled={isSigningIn}
          aria-label="Đăng nhập bằng Google"
          className="spring-press mt-6 flex min-h-[54px] w-full items-center justify-center gap-3 rounded-full border border-slate-900/10 bg-white px-6 text-[15px] font-semibold text-[#1F1F1F] shadow-[0_14px_34px_-10px_rgba(15,23,42,0.22)] transition-opacity hover:bg-white/95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 disabled:cursor-not-allowed disabled:opacity-75"
        >
          {isSigningIn ? (
            <>
              <Loader2 size={19} className="animate-spin text-[#1F1F1F]" aria-hidden="true" />
              <span>Đang kết nối Google...</span>
            </>
          ) : (
            <>
              <svg
                width="20"
                height="20"
                viewBox="0 0 48 48"
                aria-hidden="true"
                className="shrink-0"
              >
                <path
                  fill="#EA4335"
                  d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                />
                <path
                  fill="#4285F4"
                  d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                />
                <path
                  fill="#FBBC05"
                  d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                />
                <path
                  fill="#34A853"
                  d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                />
              </svg>
              <span>Đăng nhập bằng Google</span>
            </>
          )}
        </button>

        {rememberedAccountsCount > 1 && (
          <div className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs font-medium text-indigo-200/85">
            <Users size={13} aria-hidden="true" className="shrink-0" />
            <span>
              Đã ghi nhớ {rememberedAccountsCount} tài khoản Google đã liên kết trước đó
            </span>
          </div>
        )}

        {/* Privacy reassurance */}
        <div className="mt-4 flex items-center justify-center gap-2 text-center text-xs text-white/55">
          <ShieldCheck size={14} aria-hidden="true" className="shrink-0 text-emerald-300/80" />
          <span>Chỉ đọc hóa đơn đăng ký từ Gmail · Không gửi hay xóa email</span>
        </div>
      </main>
    </div>
  );
}
