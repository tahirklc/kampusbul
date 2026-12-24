import { Ionicons } from '@expo/vector-icons';

export type IoniconName = keyof typeof Ionicons.glyphMap;

export function formatRelativeDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return '';
  }

  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  if (diffMin < 1) return 'Az önce';
  if (diffMin < 60) return `${diffMin} dk önce`;
  if (diffHour < 24) return `${diffHour} sa önce`;
  if (diffDay < 7) return `${diffDay} gün önce`;

  return date.toLocaleDateString('tr-TR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatFullDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return date.toLocaleString('tr-TR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatCoords(lat: number | null, lng: number | null): string | null {
  if (lat == null || lng == null) return null;
  return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
}

export function getCategoryIcon(category: string): IoniconName {
  switch (category) {
    case 'Elektronik':
      return 'phone-portrait-outline';
    case 'Kimlik / Kart':
      return 'card-outline';
    case 'Cüzdan / Çanta':
      return 'briefcase-outline';
    case 'Anahtar':
      return 'key-outline';
    case 'Kitap / Defter':
      return 'book-outline';
    case 'Giyim / Aksesuar':
      return 'shirt-outline';
    default:
      return 'cube-outline';
  }
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'KB';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function translateAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'E-posta veya şifre hatalı. Lütfen bilgilerinizi kontrol edin.';
  }
  if (lower.includes('email not confirmed')) {
    return 'E-posta adresiniz henüz doğrulanmamış. Gelen kutunuzu kontrol edin veya Supabase Auth ayarlarından "Confirm email" seçeneğini kapatın.';
  }
  if (lower.includes('user already registered')) {
    return 'Bu e-posta adresi ile zaten bir hesap bulunuyor. Giriş yapmayı deneyin.';
  }
  if (lower.includes('password should be at least')) {
    return 'Şifreniz en az 6 karakter olmalıdır.';
  }
  if (lower.includes('unable to validate email') || lower.includes('invalid email')) {
    return 'Lütfen geçerli bir e-posta adresi girin.';
  }
  if (lower.includes('rate limit')) {
    return 'Çok fazla deneme yaptınız. Lütfen birkaç dakika bekleyip tekrar deneyin.';
  }
  if (lower.includes('network request failed') || lower.includes('fetch')) {
    return 'Sunucuya bağlanılamadı. İnternet bağlantınızı ve Supabase .env ayarlarınızı kontrol edin.';
  }
  return message;
}
