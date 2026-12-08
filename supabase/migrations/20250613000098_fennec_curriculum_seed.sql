-- Stage 5: Fennec 4-week curriculum + checklist seed (placeholder YouTube IDs).
-- Ön/Son Test uses existing survey_responses forms (no separate survey seed).

do $$
declare
  v_course_id uuid := 'f01ec001-c0a0-4f00-a001-000000000001';
begin
  if not exists (select 1 from public.fennec_courses where id = v_course_id) then
    raise notice 'FNK course missing; skip curriculum seed';
    return;
  end if;

  -- Idempotent: clear existing seeded curriculum for this course only when empty of progress.
  if exists (
    select 1
    from public.lesson_progress lp
    join public.fennec_lessons l on l.id = lp.lesson_id
    where l.course_id = v_course_id
  ) then
    raise notice 'FNK lesson progress exists; skip reseeding curriculum';
    return;
  end if;

  delete from public.fennec_lessons where course_id = v_course_id;

  -- ========== Week 1 ==========
  insert into public.fennec_lessons (id, course_id, week_number, sort_order, title, booklet_pages, description)
  values
    ('f01ec001-1e55-4001-a001-000000000101', v_course_id, 1, 1,
     'Fennek Tilkisi ve Biyomimikri', 's. 1–3',
     'Fennek tilkisinin hangi özelliğinin Duko’ya ilham verdiğini keşfet.'),
    ('f01ec001-1e55-4001-a001-000000000102', v_course_id, 1, 2,
     'Bot mu, Robot mu? & Duko''nun 4 Parçası', 's. 4',
     'Beyin, Yüz, Dokunma, Kalp parçalarını tanı.'),
    ('f01ec001-1e55-4001-a001-000000000103', v_course_id, 1, 3,
     'Teknik Çizim ve Maket Bıçağı Güvenliği', 's. 5–6',
     'Veli gözetimi; maks. 65 mm boy × 62 mm genişlik; USB/ekran/dokunma açıklıkları.'),
    ('f01ec001-1e55-4001-a001-000000000104', v_course_id, 1, 4,
     'Karton Maket Yapımı ve İsimlendirme', 's. 7–8',
     'Karton maketi kes, birleştir ve isimlendir.');

  -- ========== Week 2 ==========
  insert into public.fennec_lessons (id, course_id, week_number, sort_order, title, booklet_pages, description)
  values
    ('f01ec001-1e55-4001-a001-000000000201', v_course_id, 2, 1,
     'Duko Neden Üçgen?', 's. 9–10',
     'Fennek kulakları, sağlamlık, denge ve göz hizası ergonomisi.'),
    ('f01ec001-1e55-4001-a001-000000000202', v_course_id, 2, 2,
     'Karton Maketten 3D Baskı Gövdeye', 's. 10, 13–14',
     'Katman katman üretim mantığı.'),
    ('f01ec001-1e55-4001-a001-000000000203', v_course_id, 2, 3,
     '3D Kalem ile Kişisel Aksesuar Tasarımı', 's. 11–12',
     'Maks. 20 mm; ekranı ve dokunma alanını kapatmama. Alternatif malzeme notu kabul edilir.');

  -- ========== Week 3 ==========
  insert into public.fennec_lessons (id, course_id, week_number, sort_order, title, booklet_pages, description)
  values
    ('f01ec001-1e55-4001-a001-000000000301', v_course_id, 3, 1,
     'Kapalı Devre Mantığı ve Altın Renk Kuralı', 's. 15',
     'Siyah=GND, Kırmızı=3.3V, Sarı=Sinyal.'),
    ('f01ec001-1e55-4001-a001-000000000302', v_course_id, 3, 2,
     'Ekran ve Dokunma Sensörü Kablolaması', 's. 16',
     'Ekran pin 5–6; dokunma pin 3.'),
    ('f01ec001-1e55-4001-a001-000000000303', v_course_id, 3, 3,
     'USB Öncesi Son Kontrol ve İlk Açılış', 's. 17',
     '“Benimle tanış!” ekranı ve sorun giderme.'),
    ('f01ec001-1e55-4001-a001-000000000304', v_course_id, 3, 4,
     'Tek Dokunuş Mini Oyun Turnuvası', 's. 18',
     '3 deneme; kablolara dokunmadan en yüksek skor.');

  -- ========== Week 4 ==========
  insert into public.fennec_lessons (id, course_id, week_number, sort_order, title, booklet_pages, description)
  values
    ('f01ec001-1e55-4001-a001-000000000401', v_course_id, 4, 1,
     '4 Adımda Mekanik Montaj', 's. 19',
     '1: Ekranı M3×8 ile sabitle. 2: Kartı oturt & pili beyaz fişe tak. 3: 3 adet M3×50 uzun vidayı köşe menteşelerinden geçir & somunla sık. 4: İki üçgen kapağı kablo sıkıştırmadan kapat.'),
    ('f01ec001-1e55-4001-a001-000000000402', v_course_id, 4, 2,
     'Kapatmadan Önce Son Kontrol ve İlk Uyanış', 's. 19–20',
     'USB dışarıda, ekran düz, kablo sıkışmamış, dokunma açıkta; botuna isim ver.'),
    ('f01ec001-1e55-4001-a001-000000000403', v_course_id, 4, 3,
     'Telefonla Wi-Fi Panel Turu ve 100 Derslik Yolculuk', 's. 20',
     'Hatırlatıcı, alarm, oyunlar.'),
    ('f01ec001-1e55-4001-a001-000000000404', v_course_id, 4, 4,
     'Katman Ustası & Uçan Duko Turnuvası ve Mezuniyet Gösterisi', 's. 21–23',
     'Mini oyunlar ve mezuniyet demosu.');

  -- Placeholder YouTube IDs (11 chars) — replace in Admin → Akademi
  insert into public.lesson_videos (lesson_id, youtube_video_id)
  select id, case id::text
    when 'f01ec001-1e55-4001-a001-000000000101' then 'fnkW1D1seed'
    when 'f01ec001-1e55-4001-a001-000000000102' then 'fnkW1D2seed'
    when 'f01ec001-1e55-4001-a001-000000000103' then 'fnkW1D3seed'
    when 'f01ec001-1e55-4001-a001-000000000104' then 'fnkW1D4seed'
    when 'f01ec001-1e55-4001-a001-000000000201' then 'fnkW2D1seed'
    when 'f01ec001-1e55-4001-a001-000000000202' then 'fnkW2D2seed'
    when 'f01ec001-1e55-4001-a001-000000000203' then 'fnkW2D3seed'
    when 'f01ec001-1e55-4001-a001-000000000301' then 'fnkW3D1seed'
    when 'f01ec001-1e55-4001-a001-000000000302' then 'fnkW3D2seed'
    when 'f01ec001-1e55-4001-a001-000000000303' then 'fnkW3D3seed'
    when 'f01ec001-1e55-4001-a001-000000000304' then 'fnkW3D4seed'
    when 'f01ec001-1e55-4001-a001-000000000401' then 'fnkW4D1seed'
    when 'f01ec001-1e55-4001-a001-000000000402' then 'fnkW4D2seed'
    when 'f01ec001-1e55-4001-a001-000000000403' then 'fnkW4D3seed'
    when 'f01ec001-1e55-4001-a001-000000000404' then 'fnkW4D4seed'
  end
  from public.fennec_lessons
  where course_id = v_course_id;

  -- Checklists
  insert into public.lesson_checklist_items (lesson_id, sort_order, label) values
  -- W1 D1
  ('f01ec001-1e55-4001-a001-000000000101', 1, 'Fennek tilkisinin hangi özelliğinin Duko’ya ilham verdiğini söyledim'),
  ('f01ec001-1e55-4001-a001-000000000101', 2, 'Biyomimikriyi kendi cümlemle anlattım'),
  ('f01ec001-1e55-4001-a001-000000000101', 3, 'Kitapçık s. 1–3’ü veliyle birlikte gözden geçirdim'),
  -- W1 D2
  ('f01ec001-1e55-4001-a001-000000000102', 1, 'Bot ile robot farkını örnekle ayırdım'),
  ('f01ec001-1e55-4001-a001-000000000102', 2, 'Beyin, Yüz, Dokunma, Kalp parçalarını isimlendirdim'),
  ('f01ec001-1e55-4001-a001-000000000102', 3, 'Kitapçıkta 4 parçayı işaretledim'),
  -- W1 D3
  ('f01ec001-1e55-4001-a001-000000000103', 1, 'Maket bıçağını yalnızca veli gözetiminde kullanacağımı kabul ettim'),
  ('f01ec001-1e55-4001-a001-000000000103', 2, 'Ölçüleri kontrol ettim (maks. 65 mm × 62 mm)'),
  ('f01ec001-1e55-4001-a001-000000000103', 3, 'USB / ekran / dokunma boşluklarını çizimde işaretledim'),
  -- W1 D4 (approved spelling fix)
  ('f01ec001-1e55-4001-a001-000000000104', 1, 'Karton gövdeyi kestim / birleştirdim'),
  ('f01ec001-1e55-4001-a001-000000000104', 2, 'Parçalara isim yazdım'),
  ('f01ec001-1e55-4001-a001-000000000104', 3, 'Maketi sonraki hafta için sakladım'),
  -- W2 D1
  ('f01ec001-1e55-4001-a001-000000000201', 1, 'Üçgenin sağlamlık/denge katkısını anlattım'),
  ('f01ec001-1e55-4001-a001-000000000201', 2, 'Göz hizası / ergonomi notunu okudum'),
  ('f01ec001-1e55-4001-a001-000000000201', 3, 'Karton makette üçgen formu kontrol ettim'),
  -- W2 D2
  ('f01ec001-1e55-4001-a001-000000000202', 1, 'Katman katman baskı mantığını özetledim'),
  ('f01ec001-1e55-4001-a001-000000000202', 2, 'Maket ile 3D gövde farkını not ettim'),
  ('f01ec001-1e55-4001-a001-000000000202', 3, 'Kitapçık s. 13–14’ü tamamladım'),
  -- W2 D3
  ('f01ec001-1e55-4001-a001-000000000203', 1, 'Aksesuar ≤ 20 mm kuralına uydum (veya alternatif malzeme notu yazdım)'),
  ('f01ec001-1e55-4001-a001-000000000203', 2, 'Ekran ve dokunma alanını kapatmadığımı kontrol ettim'),
  ('f01ec001-1e55-4001-a001-000000000203', 3, 'Tasarımımı fotoğrafladım / kaydettim'),
  -- W3 D1
  ('f01ec001-1e55-4001-a001-000000000301', 1, 'Siyah=GND, Kırmızı=3.3V, Sarı=Sinyal kuralını ezberledim'),
  ('f01ec001-1e55-4001-a001-000000000301', 2, 'Kapalı devre olmadan botun çalışmayacağını açıkladım'),
  ('f01ec001-1e55-4001-a001-000000000301', 3, 'Pin referans kartını hazır bulundurdum'),
  -- W3 D2
  ('f01ec001-1e55-4001-a001-000000000302', 1, 'Ekran: GND/VCC/SDA/SCL → pin 5–6 eşlemesini yaptım'),
  ('f01ec001-1e55-4001-a001-000000000302', 2, 'Dokunma: GND/VCC/SIG → pin 3 eşlemesini yaptım'),
  ('f01ec001-1e55-4001-a001-000000000302', 3, 'Kablo renklerini Altın Renk Kuralı’na göre doğruladım'),
  -- W3 D3
  ('f01ec001-1e55-4001-a001-000000000303', 1, 'Polarite / gevşek fiş son kontrolünü yaptım'),
  ('f01ec001-1e55-4001-a001-000000000303', 2, 'USB ile ilk açılışı denedim'),
  ('f01ec001-1e55-4001-a001-000000000303', 3, '“Benimle tanış!” ekranını gördüm veya sorun giderme adımlarını uyguladım'),
  -- W3 D4
  ('f01ec001-1e55-4001-a001-000000000304', 1, '3 deneme yaptım, kablolara dokunmadan'),
  ('f01ec001-1e55-4001-a001-000000000304', 2, 'En yüksek skoru not ettim'),
  ('f01ec001-1e55-4001-a001-000000000304', 3, 'Güvenli oyun alanını (kabloya basmama) uyguladım'),
  -- W4 D1
  ('f01ec001-1e55-4001-a001-000000000401', 1, 'Ekranı M3×8 ile sabitledim'),
  ('f01ec001-1e55-4001-a001-000000000401', 2, 'Kartı oturtup pili beyaz fişe taktım'),
  ('f01ec001-1e55-4001-a001-000000000401', 3, '3 adet M3×50 vidayı menteşelerden geçirip somunladım'),
  ('f01ec001-1e55-4001-a001-000000000401', 4, 'İki üçgen kapağı kablo sıkıştırmadan kapattım'),
  -- W4 D2
  ('f01ec001-1e55-4001-a001-000000000402', 1, 'USB dışarıda, ekran düz, dokunma açıkta kontrolü yaptım'),
  ('f01ec001-1e55-4001-a001-000000000402', 2, 'Botuma isim verdim'),
  ('f01ec001-1e55-4001-a001-000000000402', 3, 'İlk uyanış ekranını gördüm'),
  -- W4 D3
  ('f01ec001-1e55-4001-a001-000000000403', 1, 'Telefonla panele bağlandım'),
  ('f01ec001-1e55-4001-a001-000000000403', 2, 'Hatırlatıcı / alarm / oyunlardan birini denedim'),
  ('f01ec001-1e55-4001-a001-000000000403', 3, '100 derslik yolculuk bilgisini okudum'),
  -- W4 D4 (approved wording)
  ('f01ec001-1e55-4001-a001-000000000404', 1, 'Katman Ustası ve Uçan Duko mini oyunlarını oynadım'),
  ('f01ec001-1e55-4001-a001-000000000404', 2, 'Mezuniyet gösterisi için kısa sunum / demo yaptım'),
  ('f01ec001-1e55-4001-a001-000000000404', 3, 'Son Test’e geçmeye hazırım');

end;
$$;
