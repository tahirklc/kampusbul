# KampüsBul — Kampüs Kayıp & Bulunan Eşya Mobil Uygulaması

**KampüsBul**, üniversite kampüsünde kaybolan veya bulunan eşyaların fotoğraf ve GPS konumuyla paylaşılmasını, filtrelenmesini ve sahiplerine ulaştırılmasını sağlayan React Native (Expo) + Supabase mobil uygulamasıdır.

## Sağlanan Proje Şartları

- **Açılışta Animasyonlu Splash Screen:** Marka logosu, gradyan arka plan ve akıcı açılış animasyonu.
- **Girişsiz Gezinme + Ekleme İçin Giriş Zorunluluğu:** Herkes ilanları misafir olarak inceleyebilir, arayabilir ve filtreleyebilir; yeni ilan eklemek, düzenlemek veya silmek için Supabase oturumu gerekir.
- **Supabase Kullanıcı Kaydı / Girişi (Auth):** E-posta + şifre ile kayıt olma, giriş yapma, oturumu cihazda koruma, ad-soyad güncelleme ve çıkış yapma.
- **Tam CRUD İşlemleri:**
  - **Create:** Kamera/galeri fotoğrafı ve GPS konumuyla yeni kayıp/bulunan ilanı oluşturma.
  - **Read:** Tüm ilanları listeleme, arama, tür/durum/kategori filtreleme, detay görüntüleme ve kişisel ilanları listeleme.
  - **Update:** İlanı tüm alanlarıyla düzenleme ve tek dokunuşla *"Teslim Edildi"* / *"Aktif"* durumuna alma.
  - **Delete:** Kendi ilanını onay penceresiyle veritabanından ve depolamadan kalıcı silme.
- **6 Ekran (En az 4 ekran şartı):**
  1. `AuthScreen` — Giriş Yap & Kayıt Ol
  2. `HomeScreen` — Keşfet, İstatistikler, Arama ve Filtreleme
  3. `CreateItemScreen` — Yeni İlan Oluşturma
  4. `ItemDetailScreen` — İlan Detayı, Haritada Açma ve Yönetim
  5. `EditItemScreen` — İlan Düzenleme
  6. `ProfileScreen` — Profil, İsim Güncelleme, İstatistikler ve İlanlarım
- **3 Cihaz Özelliğinin Tamamı:**
  - **Kamera ile fotoğraf çekme** (`expo-image-picker`)
  - **Galeriden görsel seçme** (`expo-image-picker`)
  - **Cihaz GPS konumunu alma + adres çözümleme + haritada açma** (`expo-location`)

---

## Kurulum Adımları

### 1. Supabase Projesini Hazırlama

1. [Supabase](https://supabase.com) üzerinden ücretsiz bir proje oluşturun.
2. Sol menüden **SQL Editor** ekranını açın, proje klasöründeki `supabase/schema.sql` dosyasının içeriğini yapıştırıp **Run** butonuna tıklayın.
   - Bu script `lost_found_items` tablosunu, RLS güvenlik kurallarını ve fotoğraf yükleme için `item-images` Storage bucket'ını tek seferde oluşturur.
3. Canlı sunumda yeni kullanıcı kaydederken e-posta onayı beklemeden anında giriş yapabilmek için:
   - **Authentication → Providers → Email** menüsünden **Confirm email** seçeneğini kapatıp kaydedin.
4. **Project Settings → API** bölümünden **Project URL** ve **anon / public key** bilgilerini kopyalayın.

### 2. `.env` Dosyasını Oluşturma

Proje kök dizinindeki `.env.example` dosyasını kopyalayıp `.env` adıyla kaydedin ve kendi anahtarlarınızı girin:

```env
EXPO_PUBLIC_SUPABASE_URL=https://PROJE-ID.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=SUPABASE-ANON-PUBLIC-KEY
```

### 3. Android Telefonda Çalıştırma

1. Android telefonunuza Google Play Store'dan **Expo Go** uygulamasını yükleyin.
2. Bilgisayar ve telefon aynı Wi-Fi ağındayken proje klasöründe şu komutu çalıştırın:

```bash
npx expo start
```

> **Sınıf / Okul Wi-Fi İpucu:** Üniversite Wi-Fi ağı cihazlar arası bağlantıyı engelliyorsa şu komutu kullanın (farklı ağlarda veya mobil veride bile çalışır):
>
> ```bash
> npx expo start --tunnel
> ```

3. Terminalde çıkan QR kodu telefonunuzdaki **Expo Go** uygulamasıyla okutun.

---

## Canlı Sunum Akışı Önerisi (28 Aralık)

1. **Kayıt / Giriş:** Yeni bir öğrenci hesabıyla anında kayıt olun (Supabase Auth).
2. **İlan Oluşturma (Create + Kamera + Konum):** *"İlan Ver"* sekmesine geçip sıradaki bir eşyanın fotoğrafını **Kamerayla Çek** butonuyla çekin, **Mevcut Konumumu Al (GPS)** butonuna basarak canlı konumu ekleyin ve yayınlayın.
3. **Listeleme & Filtreleme (Read):** *"Keşfet"* ekranında eklenen ilanı, istatistik sayaçlarını, arama ve Kayıp/Bulunan/Kategori filtrelerini gösterin.
4. **Detay & Güncelleme (Update + Harita):** İlan detayına girip **Haritada Aç** özelliğini gösterin, ardından **Düzenle** veya **Teslim Edildi Olarak İşaretle** ile veritabanı güncellemesini canlı yapın.
5. **Profil & Silme (Delete):** *"Profilim"* sekmesinde kendi ilanlarınızı ve isim düzenlemeyi gösterin, son olarak örnek bir ilanı silerek tam CRUD döngüsünü tamamlayın.
