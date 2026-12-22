-- 《史家胡同 · 漫游志》SQLite 数据库结构（8 张物理表：4 核心表 + 4 扩展表）
-- 权威来源：docs/03-design/design-spec.md 第 2 节
-- 运行约束：每次打开连接必须执行 PRAGMA foreign_keys = ON;
-- 重复导入/升级约定：seed.sql 须在事务内执行非破坏式 upsert，禁止 DROP/REPLACE 被用户表引用的 pois。

PRAGMA foreign_keys = ON;

-- 核心表 1：胡同主信息（hutongs）
CREATE TABLE IF NOT EXISTS hutongs (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  english_name TEXT NOT NULL,
  district TEXT NOT NULL,
  subdistrict TEXT NOT NULL,
  length_official_m REAL NOT NULL CHECK (length_official_m > 0),
  length_osm_m REAL NOT NULL CHECK (length_osm_m > 0),
  numbering_rule TEXT NOT NULL,
  origin_note TEXT NOT NULL,
  bounds_json TEXT NOT NULL CHECK (json_valid(bounds_json) = 1),
  transit_json TEXT NOT NULL CHECK (json_valid(transit_json) = 1),
  etiquette_json TEXT NOT NULL CHECK (json_valid(etiquette_json) = 1),
  sound_themes_json TEXT NOT NULL CHECK (json_valid(sound_themes_json) = 1),
  last_verified_date TEXT NOT NULL CHECK (last_verified_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]')
);

-- 核心表 2：景点 POI（pois，Day 3 ≥8，Day 4 ≥10，规划录入 15 条）
CREATE TABLE IF NOT EXISTS pois (
  id TEXT PRIMARY KEY,
  hutong_id TEXT NOT NULL REFERENCES hutongs(id),
  name TEXT NOT NULL,
  aliases_json TEXT NOT NULL CHECK (json_valid(aliases_json) = 1),
  house_number TEXT NOT NULL,
  old_house_number TEXT,
  side TEXT NOT NULL CHECK (side IN ('north','south')),
  category TEXT NOT NULL,
  lat REAL,
  lng REAL,
  x_from_west_m REAL,
  y_from_west_m REAL,
  coord_status TEXT NOT NULL CHECK (coord_status IN ('osm_node','osm_centroid','range_pending')),
  protection_tier TEXT,
  access_type TEXT NOT NULL CHECK (access_type IN ('open_free','open_commercial','exterior_only','conflict_pending')),
  access_status TEXT NOT NULL CHECK (access_status IN ('verified','partial','conflict','unknown')),
  opening_note TEXT NOT NULL,
  summary TEXT NOT NULL,
  story TEXT NOT NULL,
  architecture TEXT,
  sound_tag TEXT,
  correction_note TEXT,
  fact_status TEXT NOT NULL CHECK (fact_status IN ('verified','partial','conflict')),
  source_ids_json TEXT NOT NULL CHECK (json_valid(source_ids_json) = 1),
  image_path TEXT,
  image_kind TEXT NOT NULL CHECK (image_kind IN ('photo','schematic_svg')),
  fallback_svg_id TEXT NOT NULL,
  image_credit TEXT,
  license_status TEXT NOT NULL,
  audio_script TEXT,
  audio_path TEXT,
  audio_kind TEXT NOT NULL DEFAULT 'tts_script' CHECK (audio_kind IN ('tts_script','recorded_audio','soundscape_clip','none')),
  audio_credit TEXT,
  audio_duration_sec INTEGER CHECK (audio_duration_sec IS NULL OR audio_duration_sec >= 0),
  voxel_asset_id TEXT, -- 可空的稳定模型键，多个 POI 可共用
  stamp_design_id TEXT NOT NULL,
  stamp_tagline TEXT,
  last_verified_date TEXT NOT NULL CHECK (last_verified_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  CHECK (
    (coord_status = 'range_pending' AND lat IS NULL AND lng IS NULL AND x_from_west_m IS NULL AND y_from_west_m IS NULL)
    OR
    (coord_status IN ('osm_node','osm_centroid') AND lat IS NOT NULL AND lng IS NOT NULL AND lat BETWEEN -90 AND 90 AND lng BETWEEN -180 AND 180)
  )
);

-- 核心表 3：推荐路线（routes，2 条；逐段距离未实测前可存 NULL）
CREATE TABLE IF NOT EXISTS routes (
  id TEXT PRIMARY KEY,
  hutong_id TEXT NOT NULL REFERENCES hutongs(id),
  title TEXT NOT NULL,
  theme TEXT NOT NULL,
  distance_m REAL CHECK (distance_m IS NULL OR distance_m >= 0),
  estimated_walk_min INTEGER CHECK (estimated_walk_min IS NULL OR estimated_walk_min >= 0),
  estimated_visit_min INTEGER CHECK (estimated_visit_min IS NULL OR estimated_visit_min >= 0),
  highlight_note TEXT NOT NULL,
  route_badge_stamp_id TEXT
);

-- 核心表 4：路线站点关联（route_stops；微花园沿途解说写入 tip，不建伪 POI）
CREATE TABLE IF NOT EXISTS route_stops (
  route_id TEXT NOT NULL REFERENCES routes(id) ON DELETE CASCADE,
  stop_order INTEGER NOT NULL CHECK (stop_order > 0),
  poi_id TEXT NOT NULL REFERENCES pois(id),
  tip TEXT,
  PRIMARY KEY (route_id, stop_order)
);

-- 扩展表 5：收藏、院落短笔记与图鉴多照片相册（user_marks · EXT-01）
CREATE TABLE IF NOT EXISTS user_marks (
  poi_id TEXT PRIMARY KEY REFERENCES pois(id) ON DELETE RESTRICT,
  is_favorite INTEGER NOT NULL DEFAULT 0 CHECK (is_favorite IN (0,1)),
  is_visited INTEGER NOT NULL DEFAULT 0 CHECK (is_visited IN (0,1)),
  note TEXT NOT NULL DEFAULT '',
  photo_uris_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(photo_uris_json) = 1),
  updated_at TEXT NOT NULL CHECK (updated_at GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]*')
);

-- 扩展表 6：拍照打卡盖章记录（stamp_records · FUNC-STAMP-01）
CREATE TABLE IF NOT EXISTS stamp_records (
  id TEXT PRIMARY KEY,
  poi_id TEXT NOT NULL REFERENCES pois(id) ON DELETE RESTRICT,
  photo_uri TEXT CHECK (photo_uri IS NULL OR length(trim(photo_uri)) > 0),
  caption TEXT NOT NULL DEFAULT '',
  stamp_color TEXT NOT NULL CHECK (stamp_color IN ('vermilion','indigo','ochre','pine')),
  stamped_at TEXT NOT NULL CHECK (stamped_at GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]*'),
  lat REAL,
  lng REAL,
  geo_source TEXT NOT NULL DEFAULT 'none' CHECK (geo_source IN ('none','device_gps','manual_poi')),
  CHECK (
    (geo_source = 'none' AND lat IS NULL AND lng IS NULL)
    OR
    (geo_source IN ('device_gps','manual_poi') AND lat IS NOT NULL AND lng IS NOT NULL AND lat BETWEEN -90 AND 90 AND lng BETWEEN -180 AND 180)
  )
);
CREATE INDEX IF NOT EXISTS idx_stamp_poi ON stamp_records(poi_id);

-- 扩展表 7：漫游手记主表（journal_entries · FUNC-JOURNAL-01）
CREATE TABLE IF NOT EXISTS journal_entries (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL CHECK (length(trim(title)) > 0),
  body TEXT NOT NULL,
  route_id TEXT REFERENCES routes(id) ON DELETE SET NULL,
  mood_tags_json TEXT NOT NULL CHECK (json_valid(mood_tags_json) = 1),
  weather_tag TEXT,
  template_id TEXT NOT NULL CHECK (template_id IN ('editorial_paper','polaroid_collage','minimal_cinema')),
  aspect_ratio TEXT NOT NULL CHECK (aspect_ratio IN ('3:4','1:1','9:16')),
  visit_date TEXT NOT NULL CHECK (visit_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  created_at TEXT NOT NULL CHECK (created_at GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]*'),
  updated_at TEXT NOT NULL CHECK (updated_at GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]*')
);

-- 扩展表 8：手记图文与关联点位（journal_media · FUNC-JOURNAL-01）
CREATE TABLE IF NOT EXISTS journal_media (
  id TEXT PRIMARY KEY,
  entry_id TEXT NOT NULL REFERENCES journal_entries(id) ON DELETE CASCADE,
  poi_id TEXT REFERENCES pois(id) ON DELETE SET NULL,
  photo_uri TEXT NOT NULL CHECK (length(trim(photo_uri)) > 0),
  caption TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL CHECK (sort_order > 0)
);
CREATE INDEX IF NOT EXISTS idx_journal_media_entry ON journal_media(entry_id);
