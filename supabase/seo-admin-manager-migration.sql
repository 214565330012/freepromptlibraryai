-- AI Artist Craft SEO Manager
-- Additive migration only: preserves all existing prompts, Sapua cards, categories and site settings.
-- Run this file once in Supabase SQL Editor before deploying the matching Admin/SEO code.

alter table public.prompts
  add column if not exists seo_title_en text not null default '',
  add column if not exists seo_title_hi text not null default '',
  add column if not exists seo_description_en text not null default '',
  add column if not exists seo_description_hi text not null default '',
  add column if not exists seo_search_phrases text not null default '';

alter table public.prompt_categories
  add column if not exists seo_title_en text not null default '',
  add column if not exists seo_title_hi text not null default '',
  add column if not exists seo_description_en text not null default '',
  add column if not exists seo_description_hi text not null default '',
  add column if not exists seo_search_phrases text not null default '';

alter table public.sapua_items
  add column if not exists seo_title_en text not null default '',
  add column if not exists seo_title_hi text not null default '',
  add column if not exists seo_description_en text not null default '',
  add column if not exists seo_description_hi text not null default '',
  add column if not exists seo_search_phrases text not null default '';

create table if not exists public.site_page_seo (
  page_key text primary key,
  page_label text not null,
  page_path text not null,
  seo_title_en text not null default '',
  seo_title_hi text not null default '',
  seo_description_en text not null default '',
  seo_description_hi text not null default '',
  seo_search_phrases text not null default '',
  updated_at timestamptz not null default now()
);

alter table public.site_page_seo enable row level security;
drop policy if exists "Public can read active page SEO settings" on public.site_page_seo;
drop policy if exists "Admins manage page SEO settings" on public.site_page_seo;
create policy "Public can read active page SEO settings" on public.site_page_seo
  for select to anon, authenticated using (true);
create policy "Admins manage page SEO settings" on public.site_page_seo
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select on public.site_page_seo to anon, authenticated;
grant insert, update, delete on public.site_page_seo to authenticated;

-- Seed useful page-level SEO defaults and the user's supplied keyword map.
-- Search phrases are admin planning notes; they are NOT emitted as obsolete meta-keywords tags.
insert into public.site_page_seo
  (page_key, page_label, page_path, seo_title_en, seo_title_hi, seo_description_en, seo_description_hi, seo_search_phrases)
values
  ('home', 'Homepage', '/',
   'Free AI Photo Prompts & Image Prompts Copy-Paste | AI Artist Craft',
   'फ्री AI फोटो प्रॉम्प्ट और फोटो बनाने के लिए कॉपी-पेस्ट प्रॉम्प्ट | AI Artist Craft',
   'Explore free AI photo prompts, image editing ideas and copy-paste prompts for Gemini and ChatGPT. Discover creative photo and video prompts on AI Artist Craft.',
   'Gemini और ChatGPT के लिए फ्री AI फोटो प्रॉम्प्ट, फोटो एडिटिंग आइडिया और कॉपी-पेस्ट प्रॉम्प्ट खोजें।',
   'ai artist craft; free prompt copy-paste; free photo prompt copy-paste website; free AI image prompts library; free AI image prompts generator; Gemini prompts; ChatGPT prompts'),
  ('all_prompts', 'All Prompts Page', '/all-prompts.html',
   'Free AI Photo & Video Prompts Copy-Paste | AI Artist Craft',
   'फ्री AI फोटो और वीडियो प्रॉम्प्ट कॉपी-पेस्ट | AI Artist Craft',
   'Browse free AI photo editing prompts and AI video prompts. Find copy-paste ideas for Gemini, ChatGPT and other AI image or video tools.',
   'Gemini, ChatGPT और अन्य AI टूल के लिए फ्री फोटो एडिटिंग और वीडियो प्रॉम्प्ट ब्राउज़ करें।',
   'free prompt copy-paste; free photo prompt copy-paste; new photo prompt copy-paste; photo prompt free copy-paste; AI photo editing prompt; Gemini prompts; ChatGPT prompt'),
  ('photo_prompts', 'Photo Prompts Collection', '/all-prompts.html?view=photo',
   'Free AI Photo Prompts Copy-Paste for Gemini & ChatGPT | AI Artist Craft',
   'Gemini और ChatGPT के लिए फ्री AI फोटो प्रॉम्प्ट कॉपी-पेस्ट',
   'Find free AI photo prompts, photo editing prompts and image creation prompts to copy and paste into Gemini or ChatGPT. Explore portraits, couples, boys, girls and more.',
   'Gemini और ChatGPT में कॉपी-पेस्ट करने के लिए फ्री AI फोटो प्रॉम्प्ट, फोटो एडिटिंग प्रॉम्प्ट और इमेज बनाने के आइडिया खोजें।',
   'Free Photo Prompts Copy-Paste Gemini ChatGPT; AI Photo Prompts Copy-Paste; Photo Banane Ki Prompt Copy-Paste; Photo Editing Prompts Copy-Paste; Free AI Image Prompts Copy-Paste; free photo prompt copy-paste; photo prompt free copy-paste; free photo prompt generator Gemini ChatGPT; photo prompt copy-paste for ChatGPT; photo prompt copy-paste for Gemini; AI photo editing prompt; Trending AI Photo Editing Prompts; AI photo prompt free; copy paste photo editing prompts; Google Gemini AI photo editing prompts; ChatGPT photo editing prompts; ChatGPT image prompts; Midjourney free prompts; Bing AI image creator prompts; Trending AI photo editing prompts copy paste; Viral Instagram photo editing prompts; Free AI image prompts library; Free AI image prompts generator; Best AI photo prompts for free; AI photo editing prompts for boys girls couples; Saree AI photo prompt; Saree wali photo ka AI prompt; photo editing prompt in Hindi; Trending AI photo prompt copy paste; Apni photo ko AI se edit karne ka prompt; Couple photo editing prompt Hindi; Viral Instagram reel photo editing prompts; Aesthetic girl photo prompt for Instagram; Cinematic bike rider photo editing prompt; Professional LinkedIn headshot prompt for free; 3D miniature name photo prompt; Realistic village background photo prompt; Pre-wedding couple photo AI prompt'),
  ('video_prompts', 'Video Prompts Collection', '/all-prompts.html?view=video',
   'Free AI Video Prompts Copy-Paste | Gemini & ChatGPT | AI Artist Craft',
   'फ्री AI वीडियो प्रॉम्प्ट कॉपी-पेस्ट | AI Artist Craft',
   'Explore free AI video generation prompts with ready-to-copy ideas for creative videos, reels, animation and cinematic scenes.',
   'क्रिएटिव वीडियो, रील, एनीमेशन और सिनेमैटिक सीन बनाने के लिए फ्री AI वीडियो प्रॉम्प्ट खोजें।',
   'free AI video prompts; AI video prompts copy paste; Gemini video prompts; ChatGPT video prompt; viral video prompt'),
  ('celebration_prompts', 'Celebration Prompts Collection', '/all-prompts.html?view=celebration',
   'Wedding, Birthday & Baby Photo Prompts Copy-Paste | AI Artist Craft',
   'शादी, जन्मदिन और बेबी फोटो प्रॉम्प्ट कॉपी-पेस्ट | AI Artist Craft',
   'Explore free wedding, birthday, baby birthday, couple and festival AI photo prompts for Gemini and ChatGPT. Copy a prompt and create your celebration photos.',
   'Gemini और ChatGPT के लिए शादी, जन्मदिन, बेबी बर्थडे, कपल और त्योहारों के फ्री AI फोटो प्रॉम्प्ट खोजें।',
   'Wedding Photo Prompts Copy-Paste Gemini ChatGPT; Birthday Photo Prompts Copy-Paste; baby photo prompt copy-paste; Navratri photo editing prompt; Diwali AI photo prompts; Holi prompt; Winter couple prompts; Couple photo editing prompt Hindi; Pre-wedding couple photo AI prompt'),
  ('sapua_collection', 'Sapua Collection Page', '/sapua.html',
   'Free Sapua Video Prompts Copy-Paste | AI Artist Craft',
   'फ्री सपुआ वीडियो प्रॉम्प्ट कॉपी-पेस्ट | AI Artist Craft',
   'Explore Sapua video prompt cards, watch sample videos and copy prompts to create consistent Sapua character videos with AI tools.',
   'सपुआ वीडियो प्रॉम्प्ट कार्ड देखें, सैंपल वीडियो चलाएं और AI टूल से सपुआ वीडियो बनाने के लिए प्रॉम्प्ट कॉपी करें।',
   'Sapua video prompts; Sapua AI video prompts; Sapua prompt copy-paste; AI Artist Craft Sapua'),
  ('story', 'AI Story Page', '/story.html',
   'AI Story Prompts | AI Artist Craft',
   'AI स्टोरी प्रॉम्प्ट | AI Artist Craft',
   'Explore AI story prompt ideas and creative storytelling resources from AI Artist Craft.',
   'AI Artist Craft पर AI स्टोरी प्रॉम्प्ट और कहानी बनाने के क्रिएटिव आइडिया खोजें।',
   'AI story prompts; free story prompts; ChatGPT story prompt; Gemini story prompt'),
  ('category_directory', 'Category Directory Page', '/category.html',
   'Browse Free AI Photo & Video Prompt Categories | AI Artist Craft',
   'फ्री AI फोटो और वीडियो प्रॉम्प्ट कैटेगरी देखें | AI Artist Craft',
   'Browse AI photo and video prompt categories including wedding, birthday, boys, girls, couples, fashion and festivals.',
   'शादी, जन्मदिन, लड़कों, लड़कियों, कपल, फैशन और त्योहारों की AI फोटो और वीडियो प्रॉम्प्ट कैटेगरी देखें।',
   'AI photo prompt categories; wedding photo prompt; birthday photo prompt; boys AI photo editing prompt; girls AI photo prompt; couple AI photo prompt')
on conflict (page_key) do nothing;

-- Give existing categories and cards a relevant starter keyword map from the supplied search terms.
-- Admins can edit these notes per category/card at any time. Existing non-empty SEO notes are preserved.
update public.prompt_categories
set seo_search_phrases = case
  when lower(name) like '%wedding%' or lower(name) like '%pre-wedding%' then 'Wedding Photo Prompts Copy-Paste Gemini ChatGPT; Pre-wedding couple photo AI prompt; Couple photo editing prompt Hindi'
  when lower(name) like '%birthday%' or lower(name) like '%baby%' then 'Birthday Photo Prompts Copy-Paste; Baby photo prompt Copy-Paste; Free AI photo prompt for birthday'
  when lower(name) like '%couple%' then 'AI photo editing prompts for couples; Winter couple prompts; Couple photo editing prompt Hindi; Pre-wedding couple photo AI prompt'
  when lower(name) like '%saree%' or lower(name) like '%traditional%' then 'Saree AI photo prompt; Saree wali photo ka AI prompt; Photo editing prompt in Hindi'
  when lower(name) like '%navratri%' then 'Navratri photo editing prompt; Trending AI photo prompt copy paste'
  when lower(name) like '%diwali%' then 'Diwali AI photo prompts; Free AI photo prompts Copy-Paste'
  when lower(name) like '%holi%' then 'Holi photo prompt; Trending AI photo editing prompts copy paste'
  when lower(name) like '%festival%' then 'Navratri photo editing prompt; Diwali AI photo prompts; Holi prompt; Free AI Photo Prompts Copy-Paste'
  when lower(name) like '%boy%' or lower(name) like '%men%' then 'AI photo editing prompts for boys; Boys AI photo editing prompt copy-paste; Free Photo Prompts'
  when lower(name) like '%girl%' or lower(name) like '%women%' then 'AI photo editing prompts for girls; Aesthetic girl photo prompt for Instagram; Free Photo Prompts'
  else 'Free AI Photo Prompts Copy-Paste; AI Photo Prompts Copy-Paste; Photo Banane Ki Prompt Copy-Paste; Photo Editing Prompts Copy-Paste'
end,
updated_at = now()
where coalesce(seo_search_phrases, '') = '';

update public.prompts
set seo_search_phrases = case
  when lower(category) like '%wedding%' or lower(title) like '%wedding%' then 'Wedding Photo Prompts Copy-Paste Gemini ChatGPT; Pre-wedding couple photo AI prompt; Couple photo editing prompt Hindi'
  when lower(category) like '%birthday%' or lower(title) like '%birthday%' or lower(title) like '%baby%' then 'Birthday Photo Prompts Copy-Paste; Baby photo prompt Copy-Paste; Free AI photo prompt'
  when lower(category) like '%couple%' or lower(title) like '%couple%' then 'AI photo editing prompts for couples; Winter couple prompts; Couple photo editing prompt Hindi; Pre-wedding couple photo AI prompt'
  when lower(category) like '%saree%' or lower(title) like '%saree%' then 'Saree AI photo prompt; Saree wali photo ka AI prompt; Photo editing prompt in Hindi'
  when lower(category) like '%navratri%' or lower(title) like '%navratri%' then 'Navratri photo editing prompt; Trending AI photo prompt copy paste'
  when lower(category) like '%diwali%' or lower(title) like '%diwali%' then 'Diwali AI photo prompts; Free AI photo prompts Copy-Paste'
  when lower(category) like '%holi%' or lower(title) like '%holi%' then 'Holi photo prompt; Trending AI photo editing prompts copy paste'
  when lower(category) like '%boy%' or lower(title) like '%boy%' then 'AI photo editing prompts for boys; Boys AI photo editing prompt copy-paste; Free Photo Prompts'
  when lower(category) like '%girl%' or lower(title) like '%girl%' then 'AI photo editing prompts for girls; Aesthetic girl photo prompt for Instagram; Free Photo Prompts'
  when lower(type) like '%video%' then 'Free AI video prompts copy-paste; AI video generation prompt; ChatGPT video prompt'
  else 'Free Photo Prompts Copy-Paste; AI Photo Prompts Copy-Paste; Photo Banane Ki Prompt Copy-Paste; Photo Editing Prompts Copy-Paste; Free AI Image Prompts Copy-Paste'
end,
updated_at = now()
where coalesce(seo_search_phrases, '') = '';

update public.sapua_items
set seo_search_phrases = 'Sapua video prompt; Sapua AI video prompts; Sapua prompt copy-paste; AI Artist Craft Sapua'
where coalesce(seo_search_phrases, '') = '';

comment on column public.prompts.seo_search_phrases is 'Admin keyword targeting notes only. Do not output as meta name=keywords.';
comment on column public.prompt_categories.seo_search_phrases is 'Admin keyword targeting notes only. Do not output as meta name=keywords.';
comment on column public.sapua_items.seo_search_phrases is 'Admin keyword targeting notes only. Do not output as meta name=keywords.';
comment on column public.site_page_seo.seo_search_phrases is 'Admin keyword targeting notes only. Do not output as meta name=keywords.';
