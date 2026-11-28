-- AI 동전 감정소 · Supabase PostgreSQL 스키마 (PRD 5장)
-- 원칙: 가격은 검증된 거래 사례에서만 산출한다. 거래(sold)·호가(listing)·매입가(offer)는 테이블을 분리한다.

create type rarity_level as enum ('S','A','B','C','D');
create type coin_condition as enum ('worn','used','fine','unc'); -- 마모 심함·일반 사용품·양호한 사용품·미사용 추정품
create type sale_channel as enum ('auction','collector','marketplace','dealer','bank');

create table data_sources (
  source_id    text primary key,
  name         text not null,
  kind         text not null check (kind in ('official','auction','marketplace','dealer','community','demo')),
  url          text,
  note         text,
  verified_by  text,
  verified_at  timestamptz
);

create table coin_variants (
  variant_id   text primary key,            -- 예: '10-red'
  denomination int  not null check (denomination in (1,5,10,50,100,500)),
  code         text not null,
  name         text not null,
  year_from    int  not null,
  year_to      int  not null,
  material     text,
  diameter_mm  numeric(5,2),
  weight_g     numeric(6,3),
  verified     boolean not null default false
);

create table coins (
  coin_id       text primary key,           -- 예: 'KR-100-1970-old'
  country       text not null default 'KR',
  denomination  int  not null check (denomination in (1,5,10,50,100,500)),
  year          int  not null,
  variant       text not null,
  variant_name  text,
  mintage       bigint,                     -- 공식 자료로 확인 전에는 NULL
  material      text,
  diameter_mm   numeric(5,2),
  weight_g      numeric(6,3),
  rarity_level  rarity_level not null default 'D',
  rarity_status text not null default 'default' check (rarity_status in ('default','candidate','verified')),
  description   text,
  obverse_image text,
  reverse_image text,
  source_url    text,
  verified_at   timestamptz,
  unique (denomination, year, variant)
);

create table coin_images (
  image_id     uuid primary key default gen_random_uuid(),
  coin_id      text not null references coins on delete cascade,
  side         text not null check (side in ('obverse','reverse','detail')),
  condition    coin_condition,
  storage_path text not null,               -- Supabase Storage 경로
  license      text not null,               -- 사용 권한 (실물 사진만 등록, 생성형 이미지 금지)
  source_id    text references data_sources,
  created_at   timestamptz not null default now()
);

create table coin_mintage (
  coin_id   text primary key references coins on delete cascade,
  year      int not null,
  mintage   bigint,
  source_id text references data_sources,
  verified  boolean not null default false
);

create table market_transactions (            -- 실제 거래 완료 사례만
  transaction_id text primary key,
  coin_id    text not null references coins on delete cascade,
  condition  coin_condition not null,
  price_krw  int not null check (price_krw > 0),
  sold_at    date not null,
  channel    sale_channel not null,
  source_id  text not null references data_sources,
  evidence_url text,
  verified   boolean not null default false,
  is_demo    boolean not null default false,
  note       text
);
create index on market_transactions (coin_id, condition) where verified;

create table market_listings (                 -- 판매 희망가(호가). 감정가 산정에 사용하지 않음
  listing_id text primary key,
  coin_id    text not null references coins on delete cascade,
  condition  coin_condition not null,
  asking_price_krw int not null check (asking_price_krw > 0),
  listed_at  date not null,
  channel    sale_channel not null,
  source_id  text not null references data_sources,
  verified   boolean not null default false,
  is_demo    boolean not null default false
);

create table dealers (
  dealer_id       text primary key,
  type            sale_channel not null,
  name            text not null,
  description     text,
  buys_circulated boolean,                     -- NULL = 확인되지 않음 → "매입 가능" 단정 금지
  buyable_years   text,
  homepage        text,
  contact         text,
  fee             text,
  cautions        text,
  last_checked_at date,
  verified        boolean not null default false
);

create table dealer_offers (                   -- 업체 매입가. 거래가와 별도 표시
  offer_id   uuid primary key default gen_random_uuid(),
  dealer_id  text not null references dealers on delete cascade,
  coin_id    text not null references coins on delete cascade,
  condition  coin_condition not null,
  offer_krw  int not null check (offer_krw > 0),
  checked_at date not null,
  verified   boolean not null default false
);

create table price_estimates (                 -- 배치로 계산한 캐시. 원본은 market_transactions
  coin_id      text not null references coins on delete cascade,
  condition    coin_condition not null,
  low_krw      int,
  median_krw   int,
  high_krw     int,
  sample_count int not null,
  confidence   text not null check (confidence in ('high','medium','low','insufficient')),
  computed_at  timestamptz not null default now(),
  primary key (coin_id, condition)
);

create table error_reports (
  report_id   uuid primary key default gen_random_uuid(),
  coin_id     text references coins,
  kind        text not null check (kind in ('misread_denomination','misread_year','wrong_price','wrong_info','other')),
  ai_result   jsonb,
  user_value  jsonb,
  message     text,
  status      text not null default 'open' check (status in ('open','reviewing','fixed','rejected')),
  created_at  timestamptz not null default now()
);

create table update_logs (
  log_id     bigserial primary key,
  version    text not null,
  table_name text,
  summary    text not null,
  author     text,
  created_at timestamptz not null default now()
);

-- ── RLS: 일반 사용자는 읽기 전용(검증 데이터), 오류 제보만 쓰기. 관리자는 service_role 로 접근 ──
alter table coins               enable row level security;
alter table coin_variants       enable row level security;
alter table coin_images         enable row level security;
alter table coin_mintage        enable row level security;
alter table market_transactions enable row level security;
alter table market_listings     enable row level security;
alter table dealers             enable row level security;
alter table dealer_offers       enable row level security;
alter table price_estimates     enable row level security;
alter table data_sources        enable row level security;
alter table error_reports       enable row level security;
alter table update_logs         enable row level security;

create policy "public read" on coins               for select using (true);
create policy "public read" on coin_variants       for select using (true);
create policy "public read" on coin_images         for select using (true);
create policy "public read" on coin_mintage        for select using (true);
create policy "public read" on price_estimates     for select using (true);
create policy "public read" on data_sources        for select using (true);
create policy "public read verified" on market_transactions for select using (verified and not is_demo);
create policy "public read verified" on market_listings     for select using (verified and not is_demo);
create policy "public read" on dealers             for select using (true);
create policy "public read verified" on dealer_offers for select using (verified);
create policy "anyone can report" on error_reports for insert with check (status = 'open');
