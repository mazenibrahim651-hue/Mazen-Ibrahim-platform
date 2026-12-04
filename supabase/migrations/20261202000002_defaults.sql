-- Default reference data. Idempotent: never overwrites edited values.

insert into public.services (key, name_ar, name_en, sort_order) values
  ('business_growth',    'تطوير الأعمال وبناء أنظمة المبيعات', 'Business Growth & Sales Systems', 1),
  ('corporate_training', 'البرنامج السنوي لتطوير المبيعات للشركات', 'Annual Sales Development Program', 2),
  ('consultation',       'جلسات استشارية فردية', '1:1 Business Consultations', 3),
  ('academy',            'أكاديمية وأدوات المبيعات', 'Sales Academy & Toolkit', 4),
  ('real_estate',        'استشارات عقارية', 'Real Estate Consultations', 5)
on conflict (key) do nothing;

-- Placeholders are empty strings: the site hides anything not configured.
insert into public.site_settings (key, value, is_public) values
  ('whatsapp_number',      '""'::jsonb, true),   -- international format, digits only, e.g. 9665XXXXXXXX
  ('contact_email',        '""'::jsonb, true),
  ('profile_photo_url',    '""'::jsonb, true),
  ('about_photo_url',      '""'::jsonb, true),
  ('social_links',         '{"instagram":"","tiktok":"","linkedin":"","youtube":"","facebook":"","x":""}'::jsonb, true),
  ('ga4_measurement_id',   '""'::jsonb, true),
  ('meta_pixel_id',        '""'::jsonb, true),
  ('show_prices',          'false'::jsonb, true),
  ('response_time_text',   '{"ar":"","en":""}'::jsonb, true),
  ('legal_pages_approved', 'false'::jsonb, true),
  ('scoring_weights',      '{"authority":25,"need":25,"budget":20,"size":15,"timeline":15}'::jsonb, false)
on conflict (key) do nothing;
