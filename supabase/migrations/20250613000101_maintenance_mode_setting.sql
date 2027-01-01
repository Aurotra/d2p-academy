-- D2P Academy | Migration 101
-- Persist admin-togglable maintenance mode in site_settings.

insert into public.site_settings (key, value)
values (
  'maintenance_mode',
  jsonb_build_object(
    'enabled', false,
    'message',
    'Web sitemizde sizlere daha iyi hizmet verebilmek için kısa süreli bakım ve güncelleme çalışması yapıyoruz. Bu süreçte aktif etkinliklerimize kayıt ve ödeme işlemleriniz kesintisiz devam etmektedir.'
  )
)
on conflict (key) do nothing;
