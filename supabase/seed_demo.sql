-- ============================================================================
-- BHOOMI – Land Rental Application
-- Idempotent Demo Land Listings Seed Script (100 Active Demo Listings)
-- Exactly 50 Agricultural + 50 Commercial (demo-bhoomi-01 .. demo-bhoomi-100)
-- Safe to rerun without creating fake registered users, duplicating rows,
-- or deleting/modifying genuine user listings (is_demo = FALSE).
-- Prerequisite: Run 001_bhoomi_schema.sql, 003_bhoomi_enhancements.sql,
--               and 004_bhoomi_master_updates.sql first.
-- ============================================================================

INSERT INTO public.platform_settings (id, demo_mode_enabled)
VALUES ('global', TRUE)
ON CONFLICT (id) DO NOTHING;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-01', '3.5 Acre Fertile Paddy & Canal Irrigated Farmland', 'Rama Rao Velagapudi', '+91 90000 00001', 'demo-land01@bhoomi.example',
    'AP', 'Andhra Pradesh', 'AP-GUNTUR', 'Guntur', 'Tenali Rural', 'Survey No. 118/2, Krishna Western Delta Canal Road, Tenali Rural',
    16.2428, 80.64, 'agricultural', 'Paddy Cultivation', 3.5, 'acres',
    42000, 'yearly', '2 Years', 'Alluvial Clay Loam',
    true, 'Krishna Canal & Borewell', true,
    'Paved Panchayat Road (Tractor Access)', 'Tool storage shed, 3-phase agricultural motor', 'Levelled delta paddy field with assured Kharif and Rabi canal water supply. Ideal for paddy, pulses, or black gram rotation.',
    'published', 'verified', 4.8, 6, 148
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-01-img-1', 'image', 'demo/paddy_guntur.jpg', '/src/assets/images/category_paddy_1797418578826.jpg', 'paddy_guntur.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-02', '4 Acre Godavari Delta Double-Crop Paddy Plot', 'Satyanarayana Murthy', '+91 90000 00002', 'demo-land02@bhoomi.example',
    'AP', 'Andhra Pradesh', 'AP-EAST_GODAVARI', 'East Godavari', 'Kadiyam', 'Survey No. 47/B, Canal Bund Road, Kadiyam Mandal',
    16.924, 81.825, 'agricultural', 'Paddy Cultivation', 4, 'acres',
    48000, 'yearly', '3 Years', 'Fertile Alluvial Soil',
    true, 'Godavari Canal', true,
    'Blacktop Village Road', 'Drying floor, tractor entry ramp', 'High-yield two-crop paddy land located close to Kadiyam agricultural market yard with year-round irrigation access.',
    'published', 'verified', 4.9, 9, 215
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-02-img-1', 'image', 'demo/paddy_east_godavari.jpg', '/src/assets/images/hero_bhoomi_farmland_1797418580155.jpg', 'paddy_east_godavari.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-03', '2.5 Acre Irrigated Farming Land near Miryalaguda', 'Narasimha Reddy', '+91 90000 00003', 'demo-land03@bhoomi.example',
    'TG', 'Telangana', 'TG-NALGONDA', 'Nalgonda', 'Miryalaguda', 'Sy. No. 204/A, Nagarjuna Sagar Left Canal Belt, Miryalaguda',
    16.874, 79.566, 'agricultural', 'Paddy & Cotton Farming', 2.5, 'acres',
    26000, 'seasonal', '1 Year', 'Black & Red Loam',
    true, 'Left Canal & Submersible Borewell', true,
    '20 ft Gravel Farm Road', 'Fencing on 3 sides, pump room', 'Suitable for paddy, cotton, or chilli cultivation with free agricultural 3-phase power connection and dependable borewell backup.',
    'published', 'verified', 4.6, 4, 112
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-03-img-1', 'image', 'demo/farming_nalgonda.jpg', '/src/assets/images/category_agriculture_1797418579118.jpg', 'farming_nalgonda.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-04', '5 Acre Cauvery Basin Paddy Cultivation Land', 'Sundaramurthy Iyer', '+91 90000 00004', 'demo-land04@bhoomi.example',
    'TN', 'Tamil Nadu', 'TN-THANJAVUR', 'Thanjavur', 'Kumbakonam', 'R.S. No. 89/4, Kumbakonam-Papanasam Road',
    10.96, 79.384, 'agricultural', 'Paddy & Banana Farming', 5, 'acres',
    55000, 'yearly', '3 Years', 'Cauvery Silt Alluvial',
    true, 'Cauvery Distributary & Borewell', true,
    'Main State Highway Access (200m)', 'Labour rest shelter, storage room', 'Rich silt soil well suited for Kuruvai and Samba paddy crops as well as intercropped pulses.',
    'published', 'verified', 4.7, 5, 134
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-04-img-1', 'image', 'demo/paddy_thanjavur.jpg', '/src/assets/images/category_paddy_1797418578826.jpg', 'paddy_thanjavur.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-05', '3 Acre Sugarcane & Paddy Field near Krishnaraja Sagar Canal', 'Gowda Basavaraj', '+91 90000 00005', 'demo-land05@bhoomi.example',
    'KA', 'Karnataka', 'KA-MANDYA', 'Mandya', 'Maddur', 'Sy. No. 63/1, Maddur-Malavalli Road, Mandya District',
    12.584, 77.044, 'agricultural', 'Farming (Paddy / Sugarcane)', 3, 'acres',
    38000, 'yearly', '2 Years', 'Red Clay Loam',
    true, 'Visvesvaraya Canal', true,
    'Paved District Road', 'Borewell backup, fencing', 'Productive irrigated agricultural parcel ideal for sugarcane, ragi, and paddy farming with easy mandi transport.',
    'published', 'verified', 4.5, 3, 96
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-05-img-1', 'image', 'demo/farm_mandya.jpg', '/src/assets/images/hero_bhoomi_farmland_1797418580155.jpg', 'farm_mandya.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-06', '6 Acre Wheat & Paddy Tubewell Irrigated Farm', 'Harpreet Singh Gill', '+91 90000 00006', 'demo-land06@bhoomi.example',
    'PB', 'Punjab', 'PB-LUDHIANA', 'Ludhiana', 'Jagraon', 'Khewat 112, Sidhwan Bet Link Road, Jagraon',
    30.788, 75.474, 'agricultural', 'Wheat & Paddy Farming', 6, 'acres',
    210000, 'yearly', '2 Years', 'Deep Fertile Loam',
    true, 'Electric Tubewell (20 HP)', true,
    'Wide Metallic Link Road', 'Tractor shed, underground pipeline irrigation', 'Laser-levelled 6-acre agricultural holding with underground water pipes and heavy-machinery road access.',
    'published', 'verified', 4.9, 8, 201
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-06-img-1', 'image', 'demo/wheat_ludhiana.jpg', '/src/assets/images/category_agriculture_1797418579118.jpg', 'wheat_ludhiana.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-07', '4 Bigha Vegetable & Paddy Cultivation Land', 'Subhashis Chatterjee', '+91 90000 00007', 'demo-land07@bhoomi.example',
    'WB', 'West Bengal', 'WB-PURBA_BARDHAMAN', 'Purba Bardhaman', 'Memari', 'Mouza Memari, Plot 512, GT Road Feeder Lane',
    23.175, 88.111, 'agricultural', 'Paddy & Potato Farming', 4, 'bigha',
    24000, 'seasonal', '1 Year', 'Gangetic Alluvial Loam',
    true, 'DVC Canal & Shallow Pump', true,
    'Concrete Village Road', 'Nearby cold storage within 3 km', 'Highly fertile Gangetic plain plot suitable for Aman/Boro paddy, potato, and seasonal vegetables.',
    'published', 'under_review', 4.4, 2, 78
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-07-img-1', 'image', 'demo/paddy_bardhaman.jpg', '/src/assets/images/category_paddy_1797418578826.jpg', 'paddy_bardhaman.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-08', '5 Acre Soybean & Wheat Black Soil Farm', 'Mahendra Patidar', '+91 90000 00008', 'demo-land08@bhoomi.example',
    'MP', 'Madhya Pradesh', 'MP-SEHORE', 'Sehore', 'Ashta', 'Khasra 78/2, Indore-Bhopal Highway Corridor, Ashta',
    23.021, 76.72, 'agricultural', 'Organic Farming (Soybean / Wheat)', 5, 'acres',
    75000, 'yearly', '3 Years', 'Deep Malwa Black Cotton Soil',
    true, '2 Borewells + Farm Pond', true,
    '25 ft All-Weather Moorum Road', 'Drip mainline, solar pump setup', 'Malwa black soil farmland ideal for Sharbati wheat, soybean, or organic pulse farming.',
    'published', 'verified', 4.7, 4, 109
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-08-img-1', 'image', 'demo/farm_sehore.jpg', '/src/assets/images/hero_bhoomi_farmland_1797418580155.jpg', 'farm_sehore.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-09', '2 Acre Mentha & Rice Farming Plot near Barabanki', 'Rajendra Prasad Verma', '+91 90000 00009', 'demo-land09@bhoomi.example',
    'UP', 'Uttar Pradesh', 'UP-BARABANKI', 'Barabanki', 'Fatehpur', 'Gata No. 319, Fatehpur-Deva Road, Barabanki',
    27.172, 81.213, 'agricultural', 'Farming (Paddy & Mentha)', 2, 'acres',
    30000, 'yearly', '2 Years', 'Sandy Loam',
    true, 'Borewell Pump', true,
    'Brick Soling Road', 'Fenced boundary, pump house', 'Beginner-friendly flat agricultural plot near Barabanki market with easy access to irrigation and local labour.',
    'published', 'pending_verification', 4.3, 2, 64
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-09-img-1', 'image', 'demo/farm_barabanki.jpg', '/src/assets/images/category_agriculture_1797418579118.jpg', 'farm_barabanki.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-10', '1.5 Acre Poultry Shed Land with 3-Phase Power', 'Muruganandam K', '+91 90000 00010', 'demo-land10@bhoomi.example',
    'TN', 'Tamil Nadu', 'TN-NAMAKKAL', 'Namakkal', 'Rasipuram', 'SF No. 214/3, Poultry Belt Outer Road, Rasipuram',
    11.463, 78.185, 'agricultural', 'Poultry Farming', 1.5, 'acres',
    22000, 'monthly', '5 Years', 'Well-Drained Red Gravel',
    true, 'Deep Borewell + 10,000L Tank', true,
    '30 ft Heavy Truck Road', '2 existing ventilated sheds (6,000 bird capacity), feed store room', 'Ready-to-operate poultry farm site in Namakkal poultry hub with drainage, overhead water tank, and backup generator pad.',
    'published', 'verified', 4.9, 7, 190
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-10-img-1', 'image', 'demo/poultry_namakkal.jpg', '/src/assets/images/shortcut_poultry_1797419843499.jpg', 'poultry_namakkal.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-11', '2 Acre Broiler Poultry & Feed Storage Land', 'Praveen Kumar Goud', '+91 90000 00011', 'demo-land11@bhoomi.example',
    'TG', 'Telangana', 'TG-RANGAREDDY', 'Rangareddy', 'Shadnagar', 'Sy. No. 98, Away from Residential Zone, Shadnagar',
    17.071, 78.204, 'agricultural', 'Poultry', 2, 'acres',
    28000, 'monthly', '3 Years', 'Hard Murrum Soil',
    true, 'Borewell', true,
    '25 ft Approach Road from NH-44', 'Chain-link fencing, staff quarters, overhead drinkers line', 'Elevated well-drained land away from village habitation, well suited for contract broiler farming.',
    'published', 'verified', 4.6, 4, 129
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-11-img-1', 'image', 'demo/poultry_shadnagar.jpg', '/src/assets/images/shortcut_poultry_1797419843499.jpg', 'poultry_shadnagar.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-12', '1 Acre Open Poultry Farm Plot near Vijayawada-Eluru Route', 'Venkateswara Rao', '+91 90000 00012', 'demo-land12@bhoomi.example',
    'AP', 'Andhra Pradesh', 'AP-KRISHNA', 'Krishna', 'Gannavaram', 'Survey 302, Rural Agri Zone, Gannavaram',
    16.541, 80.805, 'agricultural', 'Poultry', 1, 'acres',
    18000, 'monthly', '3 Years', 'Red Loam',
    true, 'Borewell', true,
    '20 ft Metal Road', 'Electricity transformer nearby, perimeter trees', 'Open levelled plot with reliable water and electricity for setting up country chicken or broiler sheds.',
    'published', 'under_review', 4.5, 2, 85
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-12-img-1', 'image', 'demo/poultry_krishna.jpg', '/src/assets/images/shortcut_poultry_1797419843499.jpg', 'poultry_krishna.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-13', '2.5 Acre Bio-Secure Poultry & Hatchery Land', 'Manoj Kulkarni', '+91 90000 00013', 'demo-land13@bhoomi.example',
    'MH', 'Maharashtra', 'MH-PUNE', 'Pune', 'Baramati', 'Gat No. 412, Baramati-Indapur Road',
    18.151, 74.577, 'agricultural', 'Poultry Farming', 2.5, 'acres',
    32000, 'monthly', '5 Years', 'Dry Hard Soil',
    true, 'Borewell & Water Storage Pond', true,
    'Tar Road Direct Entry', 'Compound wall gate, store shed, worker room', 'Bio-secure agricultural plot ideal for modern environmentally controlled (EC) poultry shed operations.',
    'published', 'verified', 4.8, 5, 144
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-13-img-1', 'image', 'demo/poultry_baramati.jpg', '/src/assets/images/shortcut_poultry_1797419843499.jpg', 'poultry_baramati.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-14', '3 Acre Dairy Farm & Green Fodder Land in Anand Belt', 'Jigneshbhai Patel', '+91 90000 00014', 'demo-land14@bhoomi.example',
    'GJ', 'Gujarat', 'GJ-ANAND', 'Anand', 'Borsad', 'Block No. 188, Anand-Borsad Dairy Corridor',
    22.411, 72.899, 'agricultural', 'Dairy Farming', 3, 'acres',
    35000, 'monthly', '5 Years', 'Goradu Sandy Loam',
    true, 'Canal & Borewell', true,
    'Paved Dairy Milk Van Route', 'Covered cattle shed for 35 cows, chaff cutter room, silage pit', 'Equipped dairy farm with adjoining 2 acres for Napier grass & green fodder cultivation near cooperative milk collection center.',
    'published', 'verified', 4.9, 10, 230
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-14-img-1', 'image', 'demo/dairy_anand.jpg', '/src/assets/images/category_dairy_farm_1797418579581.jpg', 'dairy_anand.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-15', '2 Acre Cattle Shed & Fodder Land near Kolar', 'Narayanaswamy M', '+91 90000 00015', 'demo-land15@bhoomi.example',
    'KA', 'Karnataka', 'KA-KOLAR', 'Kolar', 'Malur', 'Sy. No. 142, Malur-Hosur Agri Belt, Kolar',
    13.003, 77.94, 'agricultural', 'Dairy Farming', 2, 'acres',
    24000, 'monthly', '3 Years', 'Red Loam',
    true, '2 Borewells', true,
    '25 ft Tar Road', '20-animal cattle shed, water trough, dung compost pit', 'Clean dairy setup in Kolar milk belt with direct milk chiller access and irrigated fodder patch.',
    'published', 'verified', 4.7, 5, 138
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-15-img-1', 'image', 'demo/dairy_kolar.jpg', '/src/assets/images/category_dairy_farm_1797418579581.jpg', 'dairy_kolar.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-16', '4 Acre Modern Dairy & Silage Farming Plot', 'Gurmeet Kaur Sandhu', '+91 90000 00016', 'demo-land16@bhoomi.example',
    'PB', 'Punjab', 'PB-PATIALA', 'Patiala', 'Nabha', 'Khasra 56, Nabha-Patiala Highway Approach',
    30.376, 76.152, 'agricultural', 'Dairy Farming', 4, 'acres',
    45000, 'monthly', '5 Years', 'Loamy Soil',
    true, 'Submersible Tubewell', true,
    '24 ft Paved Road', 'Loose-housing dairy shed, milking parlor space, fodder plot', 'Spacious dairy farm suitable for Murrah buffalo or HF cow dairy enterprise with year-round green fodder capacity.',
    'published', 'verified', 4.8, 6, 156
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-16-img-1', 'image', 'demo/dairy_patiala.jpg', '/src/assets/images/category_dairy_farm_1797418579581.jpg', 'dairy_patiala.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-17', '2.5 Acre Dairy & Goat Farming Land near Warangal', 'Srinivas Rao Chintala', '+91 90000 00017', 'demo-land17@bhoomi.example',
    'TG', 'Telangana', 'TG-WARANGAL', 'Warangal', 'Narsampet', 'Sy. No. 311, Narsampet Rural Dairy Cluster',
    17.928, 79.894, 'agricultural', 'Dairy Farming', 2.5, 'acres',
    19500, 'monthly', '3 Years', 'Red Sandy Loam',
    true, 'Borewell + Open Well', true,
    '20 ft Panchayat Road', 'Tiled cattle shed, fenced paddock, fodder grass', 'Fenced farm suited for small-to-medium dairy or goat farming with uninterrupted water supply.',
    'published', 'under_review', 4.4, 3, 74
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-17-img-1', 'image', 'demo/dairy_warangal.jpg', '/src/assets/images/category_dairy_farm_1797418579581.jpg', 'dairy_warangal.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-18', '3 Acre Drip-Irrigated Grape & Onion Horticulture Plot', 'Dnyaneshwar Pawar', '+91 90000 00018', 'demo-land18@bhoomi.example',
    'MH', 'Maharashtra', 'MH-NASHIK', 'Nashik', 'Niphad', 'Gat No. 240, Pimpalgaon-Niphad Horticulture Zone',
    20.074, 74.106, 'agricultural', 'Horticulture', 3, 'acres',
    90000, 'yearly', '5 Years', 'Well-Drained Black Basaltic Loam',
    true, 'Drip System + Farm Pond + Borewell', true,
    'Paved Agri Export Road', 'Pre-installed drip lines, packhouse shed', 'Prime horticulture land in Nashik belt with drip irrigation infrastructure ready for grapes, pomegranate, tomato, or floriculture.',
    'published', 'verified', 4.9, 8, 185
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-18-img-1', 'image', 'demo/horti_nashik.jpg', '/src/assets/images/category_horticulture_1797418579270.jpg', 'horti_nashik.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-19', '2 Acre Polyhouse & Floriculture Horticulture Land', 'Ramesh Babu Naidu', '+91 90000 00019', 'demo-land19@bhoomi.example',
    'KA', 'Karnataka', 'KA-BENGALURU_RURAL', 'Bengaluru Rural', 'Devanahalli', 'Sy. No. 88/1, Doddaballapura-Devanahalli Agri Belt',
    13.247, 77.712, 'agricultural', 'Horticulture & Floriculture', 2, 'acres',
    110000, 'yearly', '5 Years', 'Red Fertile Loam',
    true, '2 High-Yield Borewells', true,
    '25 ft Tar Road', 'Shade net frame (0.5 acre), drip irrigation pump, cold room pad', 'Cool climate horticulture plot ideal for roses, capsicum, exotic vegetables, and nursery operations close to Bengaluru market.',
    'published', 'verified', 4.8, 6, 162
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-19-img-1', 'image', 'demo/horti_bengaluru.jpg', '/src/assets/images/category_horticulture_1797418579270.jpg', 'horti_bengaluru.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-20', '4 Acre Banana & Coconut Orchard Land in Pollachi Belt', 'Karthikeyan Palanisamy', '+91 90000 00020', 'demo-land20@bhoomi.example',
    'TN', 'Tamil Nadu', 'TN-COIMBATORE', 'Coimbatore', 'Pollachi', 'SF No. 122, Pollachi-Udumalpet Road',
    10.66, 77.008, 'agricultural', 'Horticulture (Banana / Coconut)', 4, 'acres',
    85000, 'yearly', '3 Years', 'Red Loamy Soil',
    true, 'PAP Canal & Borewell', true,
    'Paved Panchayat Road', 'Drip mainline, farm watchman room', 'Lush horticulture farm suitable for banana, nutmeg, turmeric intercropping, and vegetable farming.',
    'published', 'verified', 4.7, 5, 118
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-20-img-1', 'image', 'demo/horti_coimbatore.jpg', '/src/assets/images/category_horticulture_1797418579270.jpg', 'horti_coimbatore.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-21', '2.5 Acre Vegetable & Nursery Horticulture Land', 'Bhupendra Singh Solanki', '+91 90000 00021', 'demo-land21@bhoomi.example',
    'MP', 'Madhya Pradesh', 'MP-INDORE', 'Indore', 'Mhow', 'Khasra 195, Rau-Mhow Agri Road, Indore',
    22.552, 75.756, 'agricultural', 'Horticulture (Vegetables)', 2.5, 'acres',
    65000, 'yearly', '3 Years', 'Fertile Black Loam',
    true, 'Borewell + Overhead Tank', true,
    '20 ft All-Weather Road', 'Nursery poly-tunnel frame, chain-link fence', 'Close to Indore mandi; great for year-round horticulture crops like cauliflower, tomato, coriander, and papaya.',
    'published', 'verified', 4.6, 3, 91
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-21-img-1', 'image', 'demo/horti_indore.jpg', '/src/assets/images/category_horticulture_1797418579270.jpg', 'horti_indore.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-22', '3 Acre Mango & Guava Orchard Intercrop Land', 'Padmavathi Devi', '+91 90000 00022', 'demo-land22@bhoomi.example',
    'AP', 'Andhra Pradesh', 'AP-WEST_GODAVARI', 'West Godavari', 'Nuzvid Belt / Tadepalligudem', 'Survey 75/3, Tadepalligudem Upland Road',
    16.814, 81.527, 'agricultural', 'Horticulture', 3, 'acres',
    52000, 'yearly', '5 Years', 'Red Laterite Loam',
    true, 'Borewell + Micro-Sprinklers', true,
    '20 ft Gravel Road', 'Micro-irrigation lines, produce sorting shed', 'Upland horticulture orchard plot suited for guava, papaya, and high-value vegetable intercropping.',
    'published', 'pending_verification', 4.4, 2, 68
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-22-img-1', 'image', 'demo/horti_west_godavari.jpg', '/src/assets/images/category_horticulture_1797418579270.jpg', 'horti_west_godavari.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-23', '900 Sq. Ft Main Road Corner Commercial Shop', 'Vikramjit Singh Bhatia', '+91 90000 00023', 'demo-land23@bhoomi.example',
    'TG', 'Telangana', 'TG-MEDCHAL_MALKAJGIRI', 'Medchal-Malkajgiri', 'Kompally', 'Plot 14, NH-44 Service Road, Kompally Main Market',
    17.537, 78.484, 'commercial', 'Commercial Shop (Retail / Agri-Input Store)', 900, 'sq_ft',
    28000, 'monthly', '3 Years', NULL,
    true, 'Municipal Water + Borewell', true,
    '60 ft Main Highway Service Road', 'Double rolling shutter, glass frontage, customer two-wheeler parking', 'High-visibility ground-floor commercial shop space suitable for supermarket, pharmacy, seed/fertilizer outlet, or electronics showroom.',
    'published', 'verified', 4.8, 7, 245
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-23-img-1', 'image', 'demo/shop_kompally.jpg', '/src/assets/images/commercial_shop_india_1797429063849.jpg', 'shop_kompally.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-24', '1,200 Sq. Ft Roadside Retail & Hardware Shop Space', 'Arvindbhai Desai', '+91 90000 00024', 'demo-land24@bhoomi.example',
    'GJ', 'Gujarat', 'GJ-SURAT', 'Surat', 'Kamrej', 'Shop 3 & 4, Kamrej Char Rasta Commercial Complex',
    21.269, 72.96, 'commercial', 'Shop / Showroom', 1200, 'sq_ft',
    34000, 'monthly', '5 Years', NULL,
    true, 'Panchayat Water Connection', true,
    '80 ft Main Road Frontage', '3-phase commercial meter, tiled flooring, washroom, wide parking apron', 'Spacious double-bay commercial shop ideal for retail store, tractor parts showroom, or banking customer point.',
    'published', 'verified', 4.7, 4, 151
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-24-img-1', 'image', 'demo/shop_surat.jpg', '/src/assets/images/commercial_shop_india_1797429063849.jpg', 'shop_surat.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-25', '750 Sq. Ft Market Junction Commercial Shop', 'Senthil Nathan', '+91 90000 00025', 'demo-land25@bhoomi.example',
    'TN', 'Tamil Nadu', 'TN-CHENNAI', 'Chennai', 'Tambaram East', 'No. 42, Velachery Main Road, Tambaram East',
    12.924, 80.127, 'commercial', 'Commercial Shop', 750, 'sq_ft',
    38000, 'monthly', '3 Years', NULL,
    true, 'Metro Water Supply', true,
    '40 ft Main Commercial Road', 'Signage fascia, CCTV wiring, inverter backup ready', 'Busy residential-cum-commercial stretch suitable for grocery mart, clinic, dairy parlor, or retail outlet.',
    'published', 'verified', 4.6, 5, 177
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-25-img-1', 'image', 'demo/shop_chennai.jpg', '/src/assets/images/commercial_shop_india_1797429063849.jpg', 'shop_chennai.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-26', '1,000 Sq. Ft Agri-Machinery & Retail Shop Frontage', 'Sanjay Deshmukh', '+91 90000 00026', 'demo-land26@bhoomi.example',
    'MH', 'Maharashtra', 'MH-NAGPUR', 'Nagpur', 'Hingna', 'Plot 19, Hingna Road Commercial Belt, Nagpur',
    21.099, 78.979, 'commercial', 'Shop / Commercial Outlet', 1000, 'sq_ft',
    25000, 'monthly', '3 Years', NULL,
    true, 'Municipal Connection', true,
    '50 ft Wide Concrete Road', 'Front loading ramp, shutter lock, washroom', 'Well-connected shop suitable for hardware, farm equipment sales, wholesale distribution counter, or service center.',
    'published', 'under_review', 4.5, 2, 89
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-26-img-1', 'image', 'demo/shop_nagpur.jpg', '/src/assets/images/commercial_shop_india_1797429063849.jpg', 'shop_nagpur.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-27', '650 Sq. Ft Town Center Commercial Shop near Bus Stand', 'Alok Kumar Tiwari', '+91 90000 00027', 'demo-land27@bhoomi.example',
    'UP', 'Uttar Pradesh', 'UP-LUCKNOW', 'Lucknow', 'Chinhat', 'Shop 7, Faizabad Road Market, Chinhat, Lucknow',
    26.879, 81.035, 'commercial', 'Shop', 650, 'sq_ft',
    21000, 'monthly', '2 Years', NULL,
    true, 'Borewell Supply', true,
    'Main Highway Service Lane', 'Rolling shutter, glass partition, dedicated parking', 'High-footfall retail shop ready for immediate possession for retail trade, courier hub, or medical store.',
    'published', 'verified', 4.7, 4, 132
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-27-img-1', 'image', 'demo/shop_lucknow.jpg', '/src/assets/images/commercial_shop_india_1797429063849.jpg', 'shop_lucknow.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-28', '6,500 Sq. Ft Logistics Warehouse & Cold-Ready Godown', 'Anilbhai Shah', '+91 90000 00028', 'demo-land28@bhoomi.example',
    'MH', 'Maharashtra', 'MH-THANE', 'Thane', 'Bhiwandi', 'Gala No. 12, Mankoli Logistics Park, Bhiwandi',
    19.281, 73.048, 'commercial', 'Warehouse / Logistics Hub', 6500, 'sq_ft',
    135000, 'monthly', '5 Years', NULL,
    true, 'MIDC Pipeline + Borewell', true,
    '60 ft Container Trailer Road', '24 ft center height, 2 loading docks, 3-phase industrial power, security cabin', 'PEB industrial warehouse with VDF concrete flooring and container docking bay ideal for e-commerce, FMCG, or agri-commodity storage.',
    'published', 'verified', 4.9, 8, 264
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-28-img-1', 'image', 'demo/warehouse_bhiwandi.jpg', '/src/assets/images/category_commercial_warehouse_1797418581106.jpg', 'warehouse_bhiwandi.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-29', '5,000 Sq. Ft Agri-Produce & Grain Storage Godown', 'Harish Chandra Agarwal', '+91 90000 00029', 'demo-land29@bhoomi.example',
    'GJ', 'Gujarat', 'GJ-AHMEDABAD', 'Ahmedabad', 'Sanand', 'Plot 38, Sanand-Sarkhej Logistics Corridor',
    22.992, 72.381, 'commercial', 'Warehouse / Godown', 5000, 'sq_ft',
    92000, 'monthly', '3 Years', NULL,
    true, 'Borewell', true,
    '50 ft Highway Link Road', 'Elevated plinth, ventilation louvers, office cabin, truck turning yard', 'Moisture-safe elevated warehouse suited for grains, pulses, packaging material, or regional wholesale distribution.',
    'published', 'verified', 4.8, 5, 171
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-29-img-1', 'image', 'demo/warehouse_ahmedabad.jpg', '/src/assets/images/shortcut_warehouse_1797419844582.jpg', 'warehouse_ahmedabad.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-30', '4,200 Sq. Ft Highway Warehouse near Dankuni', 'Debashis Mukherjee', '+91 90000 00030', 'demo-land30@bhoomi.example',
    'WB', 'West Bengal', 'WB-HOOGHLY', 'Hooghly', 'Dankuni', 'NH-19 Dankuni Freight Corridor, Hooghly',
    22.671, 88.294, 'commercial', 'Warehouse', 4200, 'sq_ft',
    76000, 'monthly', '3 Years', NULL,
    true, 'Deep Tubewell', true,
    '4-Lane NH-19 Access', 'Fire extinguishers, high-bay LED lighting, watchman room', 'Clean covered warehouse near Dankuni railway & highway freight junction for eastern India distribution.',
    'published', 'verified', 4.7, 4, 143
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-30-img-1', 'image', 'demo/warehouse_hooghly.jpg', '/src/assets/images/category_commercial_warehouse_1797418581106.jpg', 'warehouse_hooghly.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-31', '4,800 Sq. Ft Industrial & Agri-Input Warehouse', 'Raghavendra Gupta', '+91 90000 00031', 'demo-land31@bhoomi.example',
    'UP', 'Uttar Pradesh', 'UP-GAUTAM_BUDDHA_NAGAR', 'Gautam Buddha Nagar', 'Dadri', 'Khasra 91, Eastern Peripheral Link, Dadri',
    28.549, 77.554, 'commercial', 'Warehouse', 4800, 'sq_ft',
    88000, 'monthly', '5 Years', NULL,
    true, 'Borewell Supply', true,
    '45 ft Heavy Commercial Road', 'Loading bay, office room, 24x7 gated yard', 'NCR highway-connected warehouse ideal for third-party logistics, fertilizer/seed depots, or commercial stockists.',
    'published', 'verified', 4.8, 6, 194
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-31-img-1', 'image', 'demo/warehouse_noida.jpg', '/src/assets/images/shortcut_warehouse_1797419844582.jpg', 'warehouse_noida.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-32', '3,600 Sq. Ft Commercial Storage Yard & Warehouse', 'Keshav Murthy', '+91 90000 00032', 'demo-land32@bhoomi.example',
    'KA', 'Karnataka', 'KA-MYSURU', 'Mysuru', 'Nanjangud Road', 'Plot 54, Kadakola Industrial Belt, Mysuru',
    12.192, 76.668, 'commercial', 'Warehouse & Commercial Plot', 3600, 'sq_ft',
    54000, 'monthly', '3 Years', NULL,
    true, 'Industrial Water Line', true,
    '40 ft Paved Industrial Road', 'Covered shed + open parking yard, 3-phase power', 'Versatile warehouse & open commercial yard suitable for agri-commodity storage, solar equipment, or logistics operations.',
    'published', 'verified', 4.6, 3, 115
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-32-img-1', 'image', 'demo/warehouse_mysuru.jpg', '/src/assets/images/category_commercial_warehouse_1797418581106.jpg', 'warehouse_mysuru.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-33', '4 Acre Mango & Groundnut Red Soil Farm near Chittoor', 'Venkatesulu Naidu', '+91 90000 00033', 'demo-land33@bhoomi.example',
    'AP', 'Andhra Pradesh', 'AP-CHITTOOR', 'Chittoor', 'Palamaner', 'Survey 214/1, Madanapalle-Palamaner Bypass, Palamaner',
    13.2015, 78.7492, 'agricultural', 'Horticulture & Orchards', 4, 'acres',
    38000, 'yearly', '3 Years', 'Red Sandy Loam',
    true, '2 Borewells with Drip Lines', true,
    'BT Village Approach Road', 'Barbed-wire fencing, drip manifold, pump shed', 'Well-drained red soil farmland with mature Totapuri mango trees and open intercrop space suited for groundnut or tomato cultivation.',
    'published', 'verified', 4.7, 4, 112
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-33-img-1', 'image', 'demo/horti_chittoor.jpg', '/src/assets/images/category_horticulture_1797418579270.jpg', 'horti_chittoor.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-34', '6 Acre Cotton & Chilli Black Soil Agricultural Land', 'Srinivasa Reddy', '+91 90000 00034', 'demo-land34@bhoomi.example',
    'AP', 'Andhra Pradesh', 'AP-KURNOOL', 'Kurnool', 'Nandyal Road Rural', 'Survey 88/3, Orvakal Mandal, Kurnool',
    15.6914, 78.1981, 'agricultural', 'Crop Cultivation', 6, 'acres',
    54000, 'yearly', '2 Years', 'Deep Black Cotton Soil',
    true, 'Borewell & Farm Pond', true,
    'Tractor-Grade Gravel Road', 'Lined farm pond, 5 HP submersible pump, drying yard', 'Contiguous six-acre deep black soil plot yielding strong cotton, red chilli, and Bengal gram harvests with a lined rainwater storage pond.',
    'published', 'verified', 4.5, 3, 94
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-34-img-1', 'image', 'demo/agri_kurnool.jpg', '/src/assets/images/category_agriculture_1797418579118.jpg', 'agri_kurnool.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-35', '2.5 Acre Paddy & Aquaculture Ready Land in Nellore', 'Subba Rao Nelaturu', '+91 90000 00035', 'demo-land35@bhoomi.example',
    'AP', 'Andhra Pradesh', 'AP-SRI_POTTI_SRIRAMULU_NELLORE', 'Sri Potti Sriramulu Nellore', 'Kovur', 'Survey 45/6, Pennar Canal Bund Road, Kovur',
    14.4962, 79.9885, 'agricultural', 'Paddy Cultivation', 2.5, 'acres',
    36000, 'yearly', '2 Years', 'Alluvial Silt Loam',
    true, 'Pennar Delta Canal & Borewell', true,
    'Concrete Panchayat Road', 'Strong perimeter bunds, irrigation sluice, motor room', 'Fertile Pennar basin paddy land with dependable two-season canal water and reinforced bunds for high-yield rice farming.',
    'published', 'verified', 4.6, 5, 128
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-35-img-1', 'image', 'demo/paddy_nellore.jpg', '/src/assets/images/category_paddy_1797418578826.jpg', 'paddy_nellore.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-36', '3 Acre Red Chilli & Cotton Farm near Khammam', 'Narayana Rao Paleti', '+91 90000 00036', 'demo-land36@bhoomi.example',
    'TG', 'Telangana', 'TG-KHAMMAM', 'Khammam', 'Wyra', 'Survey 162/A, Wyra Reservoir Road, Khammam',
    17.2041, 80.3512, 'agricultural', 'Vegetable & Spice Farming', 3, 'acres',
    45000, 'yearly', '2 Years', 'Black Loamy Soil',
    true, 'Wyra Canal & Open Well', true,
    '20 ft Metal Road', 'Cemented chilli drying floor, storage room, 3-phase power', 'Prime Khammam belt chilli and cotton land with dedicated sun-drying platform and easy transport access to Khammam agricultural market yard.',
    'published', 'verified', 4.8, 4, 136
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-36-img-1', 'image', 'demo/farm_khammam.jpg', '/src/assets/images/hero_bhoomi_farmland_1797418580155.jpg', 'farm_khammam.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-37', '5 Acre Double-Crop Paddy & Maize Land in Karimnagar', 'Rajeshwar Reddy', '+91 90000 00037', 'demo-land37@bhoomi.example',
    'TG', 'Telangana', 'TG-KARIMNAGAR', 'Karimnagar', 'Huzurabad', 'Survey 309/2, Manair Canal Distributary, Huzurabad',
    18.2104, 79.3991, 'agricultural', 'Paddy Cultivation', 5, 'acres',
    62000, 'yearly', '3 Years', 'Red-Black Mixed Loam',
    true, 'SRSP Canal & Borewell', true,
    'Paved Mandal Road', 'Free agricultural power connection, pipeline network', 'Flat, laser-levelled 5-acre paddy and maize plot fed by SRSP canal water with underground PVC irrigation distribution.',
    'published', 'verified', 4.7, 5, 141
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-37-img-1', 'image', 'demo/paddy_karimnagar.jpg', '/src/assets/images/category_paddy_1797418578826.jpg', 'paddy_karimnagar.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-38', '2 Acre Organic Vegetable & Polyhouse Plot in Siddipet', 'Padma Latha Goud', '+91 90000 00038', 'demo-land38@bhoomi.example',
    'TG', 'Telangana', 'TG-SIDDIPET', 'Siddipet', 'Gajwel', 'Survey 77/B, Pragnapur-Gajwel Road, Siddipet',
    17.8507, 78.6806, 'agricultural', 'Organic Farming', 2, 'acres',
    18000, 'monthly', '3 Years', 'Rich Red Loam',
    true, 'Borewell & Overhead Tank', true,
    '30 ft Blacktop Road', 'Chain-link fence, vermicompost pit, drip irrigation', 'Chemical-free red soil plot 55 km from Hyderabad Outer Ring Road, ideal for daily leafy greens, exotic vegetables, or shade-net farming.',
    'published', 'verified', 4.9, 6, 165
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-38-img-1', 'image', 'demo/horti_siddipet.jpg', '/src/assets/images/category_horticulture_1797418579270.jpg', 'horti_siddipet.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-39', '3.5 Acre Turmeric & Sugarcane Farm in Nizamabad', 'Gangadhar Deshmukh', '+91 90000 00039', 'demo-land39@bhoomi.example',
    'TG', 'Telangana', 'TG-NIZAMABAD', 'Nizamabad', 'Armoor', 'Survey 194/4, Armoor Rural, Nizamabad',
    18.7892, 78.2886, 'agricultural', 'Turmeric & Spice Cultivation', 3.5, 'acres',
    48000, 'yearly', '2 Years', 'Well-Drained Red Chalk Soil',
    true, 'Borewell & Open Well', true,
    'Paved Village Link Road', 'Turmeric boiling yard, worker rest hut, 7.5 HP pump', 'Located in Telangana’s renowned Armoor turmeric corridor. High-drainage soil suitable for turmeric, maize, and intercropped pulses.',
    'published', 'verified', 4.6, 3, 103
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-39-img-1', 'image', 'demo/agri_nizamabad.jpg', '/src/assets/images/category_agriculture_1797418579118.jpg', 'agri_nizamabad.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-40', '4 Acre Jasmine & Paddy Irrigated Land near Madurai', 'Muruganandam S', '+91 90000 00040', 'demo-land40@bhoomi.example',
    'TN', 'Tamil Nadu', 'TN-MADURAI', 'Madurai', 'Melur', 'SF No. 132/5, Periyar Main Canal Road, Melur',
    10.0315, 78.3381, 'agricultural', 'Floriculture & Paddy', 4, 'acres',
    52000, 'yearly', '2 Years', 'Fertile Red Clay Loam',
    true, 'Periyar Canal & Open Well', true,
    'Tarred Panchayat Road', 'Stone-lined well, 3-phase motor, flower packing shade', 'Productive agricultural estate near Melur with reliable canal irrigation suited for Madurai jasmine, banana, or dual-season paddy.',
    'published', 'verified', 4.7, 4, 119
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-40-img-1', 'image', 'demo/farm_madurai.jpg', '/src/assets/images/hero_bhoomi_farmland_1797418580155.jpg', 'farm_madurai.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-41', '2 Acre Turmeric & Tapioca Farm in Erode Belt', 'Senthil Kumar P', '+91 90000 00041', 'demo-land41@bhoomi.example',
    'TN', 'Tamil Nadu', 'TN-ERODE', 'Erode', 'Gobichettipalayam', 'SF No. 54/2, Bhavani River Basin, Gobichettipalayam',
    11.4547, 77.4368, 'agricultural', 'Crop Cultivation', 2, 'acres',
    34000, 'yearly', '3 Years', 'Red Sandy Clay',
    true, 'Lower Bhavani Canal & Borewell', true,
    '24 ft Tar Road', 'Drip pipeline, storage shed, gated entry', 'Bhavani canal-fed fertile plot in Erode’s premier turmeric zone with strong drainage and proximity to regulated spice markets.',
    'published', 'verified', 4.8, 5, 124
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-41-img-1', 'image', 'demo/agri_erode.jpg', '/src/assets/images/category_agriculture_1797418579118.jpg', 'agri_erode.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-42', '1.8 Acre Layer Poultry Farm Plot in Salem', 'Kavitha Balasubramanian', '+91 90000 00042', 'demo-land42@bhoomi.example',
    'TN', 'Tamil Nadu', 'TN-SALEM', 'Salem', 'Attur', 'SF No. 276/1, Thammampatti Link Road, Attur',
    11.5944, 78.6012, 'agricultural', 'Poultry Farming', 1.8, 'acres',
    22000, 'monthly', '5 Years', 'Hard Red Gravel Soil',
    true, 'High-Yield Borewell (600 ft)', true,
    '30 ft Metal Road (Feed Truck Access)', 'Concrete plinth for 2 sheds, bio-security gate, staff quarter', 'Well-ventilated elevated poultry plot situated 1.5 km from residential zones with ready concrete foundation and feed truck clearance.',
    'published', 'verified', 4.6, 3, 98
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-42-img-1', 'image', 'demo/poultry_salem.jpg', '/src/assets/images/shortcut_poultry_1797419843499.jpg', 'poultry_salem.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-43', '5 Acre Sugarcane & Soybean Land near Belagavi', 'Basavaraj Patil', '+91 90000 00043', 'demo-land43@bhoomi.example',
    'KA', 'Karnataka', 'KA-BELAGAVI', 'Belagavi', 'Gokak', 'Sy. No. 119/3, Ghataprabha Canal Road, Gokak',
    16.1691, 74.8239, 'agricultural', 'Sugarcane Cultivation', 5, 'acres',
    75000, 'yearly', '3 Years', 'Deep Black Alluvial',
    true, 'Ghataprabha Canal & Lift Irrigation', true,
    'Tractor & Harvester Accessible Road', 'Underground pipeline, implement room, boundary trees', 'High-sucrose sugarcane belt land within 12 km of cooperative sugar factories, complete with assured Ghataprabha irrigation supply.',
    'published', 'verified', 4.8, 5, 132
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-43-img-1', 'image', 'demo/agri_belagavi.jpg', '/src/assets/images/category_agriculture_1797418579118.jpg', 'agri_belagavi.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-44', '3 Acre Areca, Coffee & Pepper Estate in Shivamogga', 'Prakash Gowda H', '+91 90000 00044', 'demo-land44@bhoomi.example',
    'KA', 'Karnataka', 'KA-SHIVAMOGGA', 'Shivamogga', 'Thirthahalli', 'Sy. No. 64/1, Agumbe Road Rural, Thirthahalli',
    13.6901, 75.2442, 'agricultural', 'Plantation & Spice Farming', 3, 'acres',
    68000, 'yearly', '5 Years', 'Lateritic Forest Loam',
    true, 'Perennial Stream & Open Well', true,
    'Paved Estate Road', 'Sprinkler irrigation, drying yard, caretaker cottage', 'Scenic Malnad plantation with thriving arecanut palms, black pepper vines, and shade-grown banana supported by natural water recharge.',
    'published', 'verified', 4.9, 6, 158
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-44-img-1', 'image', 'demo/horti_shivamogga.jpg', '/src/assets/images/category_horticulture_1797418579270.jpg', 'horti_shivamogga.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-45', '2.5 Acre Dairy Cattle & Fodder Farm in Hassan', 'Manjunath Swamy', '+91 90000 00045', 'demo-land45@bhoomi.example',
    'KA', 'Karnataka', 'KA-HASSAN', 'Hassan', 'Arsikere', 'Sy. No. 203/2, Banavara Cross, Arsikere',
    13.3142, 76.2564, 'agricultural', 'Dairy Farming', 2.5, 'acres',
    19500, 'monthly', '3 Years', 'Red Loamy Soil',
    true, '2 Borewells & 10,000L Sump', true,
    '25 ft Tarred Road', '25-cow covered shed, milking parlour slab, Napier fodder plot', 'Operational dairy-ready farmland near KMF milk chilling center with existing ventilated cattle shed and 1.5 acres planted with green fodder.',
    'published', 'verified', 4.7, 4, 117
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-45-img-1', 'image', 'demo/dairy_hassan.jpg', '/src/assets/images/category_dairy_farm_1797418579581.jpg', 'dairy_hassan.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-46', '3 Acre Coconut & Paddy Farmland in Palakkad', 'Krishnankutty Nair', '+91 90000 00046', 'demo-land46@bhoomi.example',
    'KL', 'Kerala', 'KL-PALAKKAD', 'Palakkad', 'Chittur', 'Re-Sy 91/4, Kozhinjampara Road, Chittur',
    10.7003, 76.7396, 'agricultural', 'Paddy & Coconut Farming', 3, 'acres',
    50000, 'yearly', '3 Years', 'Fertile Alluvial Loam',
    true, 'Chitturpuzha Canal & Open Well', true,
    'Panchayat Tar Road', '120 bearing coconut palms, pump house, store room', 'Located in Kerala’s rice bowl with dual-crop paddy terrace and mature coconut grove around the perimeter.',
    'published', 'verified', 4.8, 4, 129
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-46-img-1', 'image', 'demo/paddy_palakkad.jpg', '/src/assets/images/category_paddy_1797418578826.jpg', 'paddy_palakkad.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-47', '2 Acre Cardamom & Pepper Spice Plot in Idukki', 'Thomas Mathew', '+91 90000 00047', 'demo-land47@bhoomi.example',
    'KL', 'Kerala', 'KL-IDUKKI', 'Idukki', 'Kattappana', 'Sy. No. 142/7, Puliyanmala Link, Kattappana',
    9.7573, 77.1181, 'agricultural', 'Spice Plantation', 2, 'acres',
    60000, 'yearly', '5 Years', 'Humus-Rich Forest Soil',
    true, 'Natural Check Dam & Sprinkler Line', true,
    'Jeep & Pickup Truck Paved Track', 'Shade canopy, overhead sprinkler system, curing store', 'Cool high-range plantation parcel ideal for cardamom, black pepper, and organic ginger with established shade canopy and water source.',
    'published', 'under_review', 4.7, 2, 87
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-47-img-1', 'image', 'demo/horti_idukki.jpg', '/src/assets/images/category_horticulture_1797418579270.jpg', 'horti_idukki.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-48', '4.5 Acre Sugarcane & Dairy Fodder Farm in Kolhapur', 'Dattatray Jadhav', '+91 90000 00048', 'demo-land48@bhoomi.example',
    'MH', 'Maharashtra', 'MH-KOLHAPUR', 'Kolhapur', 'Karveer', 'Gat No. 318, Panchganga River Belt, Karveer',
    16.705, 74.2433, 'agricultural', 'Sugarcane & Dairy Farming', 4.5, 'acres',
    82000, 'yearly', '3 Years', 'Rich Black River Loam',
    true, 'Panchganga Lift Irrigation & Well', true,
    '22 ft Concrete Farm Road', 'Chaff cutter shed, open cattle shelter, lift pipeline', 'Prime western Maharashtra farmland with perennial water, suited for combined sugarcane production and buffalo dairy operations.',
    'published', 'verified', 4.9, 6, 152
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-48-img-1', 'image', 'demo/dairy_kolhapur.jpg', '/src/assets/images/category_dairy_farm_1797418579581.jpg', 'dairy_kolhapur.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-49', '3.5 Acre Pomegranate & Drip Horticulture Land in Solapur', 'Sanjay Shinde', '+91 90000 00049', 'demo-land49@bhoomi.example',
    'MH', 'Maharashtra', 'MH-SOLAPUR', 'Solapur', 'Sangola', 'Gat No. 155/2, Sangola-Pandharpur Road, Sangola',
    17.4368, 75.1924, 'agricultural', 'Horticulture & Orchards', 3.5, 'acres',
    46000, 'yearly', '4 Years', 'Medium Light Murum Soil',
    true, 'Borewell & 20L-Litre Lined Pond', true,
    'Graded Village Road', 'Solar-assisted drip system, farm pond, wire fencing', 'Situated in India’s famous Bhagwa pomegranate hub with lined farm pond and automated solar drip irrigation layout.',
    'published', 'verified', 4.7, 4, 109
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-49-img-1', 'image', 'demo/horti_solapur.jpg', '/src/assets/images/category_horticulture_1797418579270.jpg', 'horti_solapur.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-50', '5 Acre Groundnut & Cotton Farm in Junagadh', 'Kishorbhai Patel', '+91 90000 00050', 'demo-land50@bhoomi.example',
    'GJ', 'Gujarat', 'GJ-JUNAGADH', 'Junagadh', 'Keshod', 'Survey 244, Keshod-Veraval Highway Link, Junagadh',
    21.3006, 70.2498, 'agricultural', 'Crop Cultivation', 5, 'acres',
    58000, 'yearly', '2 Years', 'Medium Black Saurashtra Soil',
    true, 'Open Well & Borewell', true,
    'Paved District Link Road', 'Concrete water channel, tractor shed, boundary bund', 'Productive Saurashtra farmland suited for groundnut, cotton, wheat, and sesame rotation with smooth highway connectivity.',
    'published', 'verified', 4.6, 3, 96
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-50-img-1', 'image', 'demo/farm_junagadh.jpg', '/src/assets/images/hero_bhoomi_farmland_1797418580155.jpg', 'farm_junagadh.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-51', '3 Acre Commercial Dairy & Lucerne Plot in Mehsana', 'Nitinbhai Chaudhary', '+91 90000 00051', 'demo-land51@bhoomi.example',
    'GJ', 'Gujarat', 'GJ-MEHSANA', 'Mehsana', 'Unjha', 'Block No. 412, Unjha-Visnagar Road, Mehsana',
    23.8037, 72.3905, 'agricultural', 'Dairy Farming', 3, 'acres',
    24000, 'monthly', '3 Years', 'Sandy Alluvial Loam',
    true, 'Tube Well with Submersible Pump', true,
    '30 ft Paved Approach', '30-animal covered barn, silage pit, water troughs', 'Dairy-ready plot in North Gujarat’s Dudhsagar cooperative zone, featuring a hygienic tiled cattle shed and green fodder acreage.',
    'published', 'verified', 4.8, 5, 134
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-51-img-1', 'image', 'demo/dairy_mehsana.jpg', '/src/assets/images/category_dairy_farm_1797418579581.jpg', 'dairy_mehsana.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-52', '8 Bigha Kinnow & Wheat Canal Farm in Sri Ganganagar', 'Harjinder Singh Brar', '+91 90000 00052', 'demo-land52@bhoomi.example',
    'RJ', 'Rajasthan', 'RJ-SRI_GANGANAGAR', 'Sri Ganganagar', 'Padampur', 'Chak 18 BB, Gang Canal Command, Padampur',
    29.6879, 73.6194, 'agricultural', 'Wheat & Citrus Farming', 8, 'bigha',
    64000, 'yearly', '2 Years', 'Fertile Alluvial Sandy Loam',
    true, 'Gang Canal Warabandi Turn', true,
    'Kacha-Pakka Link Track', 'Water storage diggi, tool room, solar fencing', 'Well-levelled canal command land in Rajasthan’s grain bowl, ideal for wheat, mustard, cotton, or Kinnow citrus orchards.',
    'published', 'verified', 4.7, 4, 105
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-52-img-1', 'image', 'demo/agri_ganganagar.jpg', '/src/assets/images/category_agriculture_1797418579118.jpg', 'agri_ganganagar.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-53', '6 Bigha Mustard & Barley Farm near Alwar', 'Mahendra Yadav', '+91 90000 00053', 'demo-land53@bhoomi.example',
    'RJ', 'Rajasthan', 'RJ-ALWAR', 'Alwar', 'Behror', 'Khasra 87, Behror-Neemrana Rural, Alwar',
    27.8872, 76.2804, 'agricultural', 'Crop Cultivation', 6, 'bigha',
    40000, 'yearly', '2 Years', 'Light Loamy Soil',
    true, 'Shared Borewell & Sprinkler Set', true,
    '20 ft Gravel Road', 'Sprinkler pipes, brick boundary markers, tube-well room', 'Flat mustard, wheat, and bajra agricultural parcel near Behror with pressurized sprinkler irrigation and fast NH-48 access.',
    'published', 'verified', 4.5, 2, 83
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-53-img-1', 'image', 'demo/farm_alwar.jpg', '/src/assets/images/hero_bhoomi_farmland_1797418580155.jpg', 'farm_alwar.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-54', '5 Acre Soybean & Onion Black Soil Farm in Ujjain', 'Rameshwar Patidar', '+91 90000 00054', 'demo-land54@bhoomi.example',
    'MP', 'Madhya Pradesh', 'MP-UJJAIN', 'Ujjain', 'Nagda Road Rural', 'Khasra 512/2, Ghattiya Tehsil, Ujjain',
    23.3682, 75.8341, 'agricultural', 'Crop Cultivation', 5, 'acres',
    55000, 'yearly', '2 Years', 'Rich Malwa Black Soil',
    true, '2 Borewells & Open Well', true,
    'PMGSY Tar Road', 'Onion ventilation storage shed, 3-phase power', 'Classic Malwa plateau black soil farmland supporting soybean, wheat, garlic, and onion cycles with an on-site ventilated storage shed.',
    'published', 'verified', 4.8, 4, 118
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-54-img-1', 'image', 'demo/agri_ujjain.jpg', '/src/assets/images/category_agriculture_1797418579118.jpg', 'agri_ujjain.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-55', '4 Acre Basmati Paddy & Wheat Farm in Karnal', 'Sukhbir Singh Sandhu', '+91 90000 00055', 'demo-land55@bhoomi.example',
    'HR', 'Haryana', 'HR-KARNAL', 'Karnal', 'Taraori', 'Khewat 49, Nilokheri-Taraori Road, Karnal',
    29.7986, 76.9359, 'agricultural', 'Paddy Cultivation', 4, 'acres',
    110000, 'yearly', '2 Years', 'Alluvial Indo-Gangetic Loam',
    true, 'Deep Tube Well & Canal', true,
    'Paved Link Road', 'Submersible motor, pucca kotha, underground pipe', 'Premium Taraori Basmati belt farmland with high soil fertility, assured tube-well irrigation, and close access to grain mandis.',
    'published', 'verified', 4.9, 7, 174
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-55-img-1', 'image', 'demo/paddy_karnal.jpg', '/src/assets/images/category_paddy_1797418578826.jpg', 'paddy_karnal.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-56', '2 Acre Broiler Poultry & Feed Plot in Sonipat', 'Pawan Malik', '+91 90000 00056', 'demo-land56@bhoomi.example',
    'HR', 'Haryana', 'HR-SONIPAT', 'Sonipat', 'Ganaur', 'Killa 14/2, Ganaur-Gohana Road, Sonipat',
    29.1318, 77.0193, 'agricultural', 'Poultry Farming', 2, 'acres',
    26000, 'monthly', '5 Years', 'Firm Alluvial Soil',
    true, 'Dedicated Submersible Borewell', true,
    '30 ft Paved Road', '2 semi-EC sheds (8,000 birds each), generator room, gate', 'Strategically placed near Delhi-NCR poultry supply corridor with two ready-to-use ventilated sheds and reliable backup power.',
    'published', 'verified', 4.7, 4, 121
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-56-img-1', 'image', 'demo/poultry_sonipat.jpg', '/src/assets/images/shortcut_poultry_1797419843499.jpg', 'poultry_sonipat.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-57', '3.5 Acre Potato & Vegetable Farm near Agra', 'Devendra Chaudhary', '+91 90000 00057', 'demo-land57@bhoomi.example',
    'UP', 'Uttar Pradesh', 'UP-AGRA', 'Agra', 'Khandauli', 'Gata 190, Yamuna Expressway Feeder, Khandauli',
    27.3256, 78.0468, 'agricultural', 'Vegetable Farming', 3.5, 'acres',
    56000, 'yearly', '2 Years', 'Friable Sandy Loam',
    true, 'Electric Tube Well', true,
    '20 ft Brick-Paved Road', '5 km from cold storages, grading shed, borewell', 'Top-performing potato and seasonal vegetable land in Khandauli belt, located minutes away from multiple commercial cold storage units.',
    'published', 'verified', 4.6, 3, 99
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-57-img-1', 'image', 'demo/farm_agra.jpg', '/src/assets/images/hero_bhoomi_farmland_1797418580155.jpg', 'farm_agra.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-58', '3 Acre Sugarcane & Fodder Land in Meerut', 'Virendra Tomar', '+91 90000 00058', 'demo-land58@bhoomi.example',
    'UP', 'Uttar Pradesh', 'UP-MEERUT', 'Meerut', 'Mawana', 'Gata 76/3, Mawana Khurd, Meerut',
    29.1031, 77.9177, 'agricultural', 'Sugarcane Cultivation', 3, 'acres',
    60000, 'yearly', '3 Years', 'Fertile Gangetic Doab Loam',
    true, 'Canal & Tube Well', true,
    'Chak Road to State Highway', 'Pump room, underground channel, tractor turnaround', 'High-yielding Upper Doab sugarcane plot near Mawana sugar mill with smooth trolley access during peak harvesting season.',
    'published', 'verified', 4.7, 3, 92
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-58-img-1', 'image', 'demo/agri_meerut.jpg', '/src/assets/images/category_agriculture_1797418579118.jpg', 'agri_meerut.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-59', '4 Acre Hirakud Canal Paddy Land in Sambalpur', 'Bikram Keshari Pradhan', '+91 90000 00059', 'demo-land59@bhoomi.example',
    'OD', 'Odisha', 'OD-SAMBALPUR', 'Sambalpur', 'Burla', 'Plot 332, Attabira-Burla Canal Road, Sambalpur',
    21.4995, 83.8691, 'agricultural', 'Paddy Cultivation', 4, 'acres',
    38000, 'yearly', '2 Years', 'Clay Loam Alluvial',
    true, 'Hirakud Command Canal', true,
    'Paved Rural Road', 'Threshing floor, sluice gate, storage hut', 'Double-cropped paddy field inside the reliable Hirakud canal command area, ideal for mechanized paddy and winter pulse farming.',
    'published', 'verified', 4.6, 3, 88
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-59-img-1', 'image', 'demo/paddy_sambalpur.jpg', '/src/assets/images/category_paddy_1797418578826.jpg', 'paddy_sambalpur.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-60', '2.5 Acre Litchi & Vegetable Orchard in Muzaffarpur', 'Anil Kumar Thakur', '+91 90000 00060', 'demo-land60@bhoomi.example',
    'BR', 'Bihar', 'BR-MUZAFFARPUR', 'Muzaffarpur', 'Mushahari', 'Khata 84, Mushahari Farm Road, Muzaffarpur',
    26.1225, 85.4292, 'agricultural', 'Horticulture & Orchards', 2.5, 'acres',
    42000, 'yearly', '3 Years', 'Calcareous Alluvial Loam',
    true, 'Shallow Borewell & Pump', true,
    'Paved Panchayat Road', '85 Shahi litchi trees, boundary fence, packing shelter', 'Established Shahi litchi orchard with open inter-row space suitable for turmeric, ginger, or winter vegetable cultivation.',
    'published', 'verified', 4.8, 4, 111
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-60-img-1', 'image', 'demo/horti_muzaffarpur.jpg', '/src/assets/images/category_horticulture_1797418579270.jpg', 'horti_muzaffarpur.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-61', '1,100 Sq. Ft Commercial Retail Shop near Jubilee Hills Checkpost', 'Kiranmai Reddy', '+91 90000 00061', 'demo-land61@bhoomi.example',
    'TG', 'Telangana', 'TG-HYDERABAD', 'Hyderabad', 'Yousufguda', 'Plot 24, Main Road, Yousufguda, Hyderabad',
    17.4354, 78.4263, 'commercial', 'Retail Shop', 1100, 'sq_ft',
    68000, 'monthly', '3 Years', NULL,
    true, 'Municipal Water Supply', true,
    '60 ft Main Arterial Road', 'Glass frontage, rolling shutter, 2-wheeler parking, washroom', 'High-visibility ground-floor commercial shop on a busy Hyderabad thoroughfare suitable for pharmacy, clinic, showroom, or organic store.',
    'published', 'verified', 4.8, 5, 186
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-61-img-1', 'image', 'demo/shop_hyderabad.jpg', '/src/assets/images/commercial_shop_india_1797429063849.jpg', 'shop_hyderabad.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-62', '7,500 Sq. Ft Industrial Warehouse on NH-65 Sangareddy', 'Prabhakar Rao', '+91 90000 00062', 'demo-land62@bhoomi.example',
    'TG', 'Telangana', 'TG-SANGAREDDY', 'Sangareddy', 'Patancheru', 'Survey 188, Pashamylaram Industrial Corridor, Patancheru',
    17.5304, 78.1872, 'commercial', 'Warehouse & Logistics', 7500, 'sq_ft',
    135000, 'monthly', '5 Years', NULL,
    true, 'Industrial Borewell', true,
    '80 ft Concrete Industrial Road', '26 ft clear height, 2 dock levellers, security cabin, 3-phase', 'PEB-constructed logistics godown near ORR Exit 3 with heavy container turning radius, epoxy trimix flooring, and office mezzanine.',
    'published', 'verified', 4.9, 6, 194
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-62-img-1', 'image', 'demo/warehouse_sangareddy.jpg', '/src/assets/images/category_commercial_warehouse_1797418581106.jpg', 'warehouse_sangareddy.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-63', '5,200 Sq. Ft Open Commercial Storage Yard near Bhongir', 'Sudhakar Goud', '+91 90000 00063', 'demo-land63@bhoomi.example',
    'TG', 'Telangana', 'TG-YADADRI_BHUVANAGIRI', 'Yadadri Bhuvanagiri', 'Bibinagar', 'Sy. No. 92, NH-163 Service Road, Bibinagar',
    17.4697, 78.7959, 'commercial', 'Storage Yard & Godown', 5200, 'sq_ft',
    48000, 'monthly', '3 Years', NULL,
    true, 'Borewell', true,
    'NH-163 Highway Frontage', 'Compound wall, 1,200 sq ft covered shed, floodlights, gate', 'Walled commercial yard along the Hyderabad-Warangal highway suited for building materials, tractor dealership, or logistics staging.',
    'published', 'verified', 4.6, 3, 114
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-63-img-1', 'image', 'demo/yard_bibinagar.jpg', '/src/assets/images/shortcut_warehouse_1797419844582.jpg', 'yard_bibinagar.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-64', '1,400 Sq. Ft Highway Retail Showroom in Visakhapatnam', 'Lakshmi Narayana Murthy', '+91 90000 00064', 'demo-land64@bhoomi.example',
    'AP', 'Andhra Pradesh', 'AP-VISAKHAPATNAM', 'Visakhapatnam', 'Madhurawada', 'Door 14-8, NH-16 Parallel Road, Madhurawada',
    17.8075, 83.3541, 'commercial', 'Retail Showroom', 1400, 'sq_ft',
    55000, 'monthly', '3 Years', NULL,
    true, 'GVMC Municipal Line', true,
    '80 ft Commercial Avenue', 'Wide 35 ft frontage, basement parking, DG backup, AC wiring', 'Corner ground-floor retail space in fast-growing Madhurawada, ideal for electronics showroom, supermarket, or banking branch.',
    'published', 'verified', 4.8, 5, 162
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-64-img-1', 'image', 'demo/shop_vizag.jpg', '/src/assets/images/commercial_shop_india_1797429063849.jpg', 'shop_vizag.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-65', '6,000 Sq. Ft Logistics Warehouse near Vijayawada Autonagar', 'Suresh Babu Koneru', '+91 90000 00065', 'demo-land65@bhoomi.example',
    'AP', 'Andhra Pradesh', 'AP-NTR', 'NTR', 'Vijayawada', 'Plot 51, Enikepadu Bypass, Vijayawada',
    16.5262, 80.7081, 'commercial', 'Warehouse & Logistics', 6000, 'sq_ft',
    96000, 'monthly', '5 Years', NULL,
    true, 'Borewell & Sump', true,
    '60 ft BT Approach to NH-16', 'Raised loading platform, fire extinguishers, office room', 'Well-ventilated distribution warehouse close to Vijayawada bypass, suited for FMCG, pharma distribution, or e-commerce fulfillment.',
    'published', 'verified', 4.7, 4, 149
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-65-img-1', 'image', 'demo/warehouse_vijayawada.jpg', '/src/assets/images/category_commercial_warehouse_1797418581106.jpg', 'warehouse_vijayawada.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-66', '850 Sq. Ft Prime Market Shop near Tirupati Bus Stand', 'Murali Mohan Reddy', '+91 90000 00066', 'demo-land66@bhoomi.example',
    'AP', 'Andhra Pradesh', 'AP-TIRUPATI', 'Tirupati', 'Tirupati Urban', 'No. 19, AIR Bypass Road, Tirupati',
    13.6229, 79.4209, 'commercial', 'Retail Shop', 850, 'sq_ft',
    44000, 'monthly', '3 Years', NULL,
    true, 'Municipal Connection', true,
    '100 ft AIR Bypass Road', 'Toughened glass door, inverter backup, signage fascia', 'Busy ground-floor retail shop with constant pilgrim and local footfall, well suited for pharmacy, cafe, travel desk, or apparel outlet.',
    'published', 'verified', 4.7, 4, 138
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-66-img-1', 'image', 'demo/shop_tirupati.jpg', '/src/assets/images/commercial_shop_india_1797429063849.jpg', 'shop_tirupati.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-67', '3,800 Sq. Ft Agri-Produce Godown in Ongole', 'Raghavendra Rao', '+91 90000 00067', 'demo-land67@bhoomi.example',
    'AP', 'Andhra Pradesh', 'AP-PRAKASAM', 'Prakasam', 'Ongole', 'Sy. No. 211, Kurnool Road, Ongole',
    15.5057, 80.0295, 'commercial', 'Agri Storage Godown', 3800, 'sq_ft',
    42000, 'monthly', '3 Years', NULL,
    true, 'Borewell', true,
    '40 ft Paved Road', 'Moisture-proof plinth, 22 ft height, truck parking apron', 'Sturdy dry-storage godown close to Ongole market yard, built for tobacco, pulses, grain bags, and fertilizer wholesale storage.',
    'published', 'verified', 4.5, 2, 89
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-67-img-1', 'image', 'demo/godown_ongole.jpg', '/src/assets/images/shortcut_warehouse_1797419844582.jpg', 'godown_ongole.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-68', '8,200 Sq. Ft Industrial Shed in Oragadam Corridor', 'Aravindhan Sundaram', '+91 90000 00068', 'demo-land68@bhoomi.example',
    'TN', 'Tamil Nadu', 'TN-KANCHIPURAM', 'Kanchipuram', 'Sriperumbudur', 'Plot C-14, SIPCOT Link Road, Sriperumbudur',
    12.9675, 79.9419, 'commercial', 'Industrial Warehouse', 8200, 'sq_ft',
    172000, 'monthly', '5 Years', NULL,
    true, 'Industrial Water Line', true,
    '60 ft Four-Lane Access', '30 ft eaves height, 100 KVA power, crane provision, CCTV', 'Grade-A industrial warehouse in Chennai’s automotive hub with heavy-duty floor load capacity and rapid connectivity to Chennai-Bengaluru NH.',
    'published', 'verified', 4.9, 6, 201
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-68-img-1', 'image', 'demo/warehouse_sriperumbudur.jpg', '/src/assets/images/category_commercial_warehouse_1797418581106.jpg', 'warehouse_sriperumbudur.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-69', '4,500 Sq. Ft Textile Packaging & Warehouse Unit in Tiruppur', 'Karthikeyan R', '+91 90000 00069', 'demo-land69@bhoomi.example',
    'TN', 'Tamil Nadu', 'TN-TIRUPPUR', 'Tiruppur', 'Avinashi Road', 'SF 408, Perumanallur Cross, Tiruppur',
    11.2008, 77.3569, 'commercial', 'Warehouse & Godown', 4500, 'sq_ft',
    72000, 'monthly', '3 Years', NULL,
    true, 'Borewell & RO Plant', true,
    '40 ft Tar Road', 'Skylight roofing, turbo ventilators, packing office, restrooms', 'Bright, dust-free commercial shed near Tiruppur bypass ideal for garment checking, carton warehousing, or courier hub operations.',
    'published', 'verified', 4.7, 4, 131
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-69-img-1', 'image', 'demo/warehouse_tiruppur.jpg', '/src/assets/images/shortcut_warehouse_1797419844582.jpg', 'warehouse_tiruppur.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-70', '950 Sq. Ft Main Road Corner Shop in Tiruchirappalli', 'Meenakshi Raman', '+91 90000 00070', 'demo-land70@bhoomi.example',
    'TN', 'Tamil Nadu', 'TN-TIRUCHIRAPPALLI', 'Tiruchirappalli', 'Thillai Nagar', '7th Cross East, Thillai Nagar, Trichy',
    10.8245, 78.6854, 'commercial', 'Retail Shop', 950, 'sq_ft',
    46000, 'monthly', '3 Years', NULL,
    true, 'Corporation Water', true,
    '50 ft Commercial Street', 'Vitrified flooring, dual shutters, customer parking', 'Sought-after corner shop in Thillai Nagar commercial precinct with strong visibility for opticals, bakery, diagnostics, or retail brand.',
    'published', 'verified', 4.8, 5, 147
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-70-img-1', 'image', 'demo/shop_trichy.jpg', '/src/assets/images/commercial_shop_india_1797429063849.jpg', 'shop_trichy.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-71', '1,250 Sq. Ft Commercial Retail Unit in Vellore', 'Dinesh Babu V', '+91 90000 00071', 'demo-land71@bhoomi.example',
    'TN', 'Tamil Nadu', 'TN-VELLORE', 'Vellore', 'Katpadi', 'No. 88, Chittoor High Road, Katpadi',
    12.9698, 79.1369, 'commercial', 'Retail Shop', 1250, 'sq_ft',
    39000, 'monthly', '3 Years', NULL,
    true, 'Municipal Water', true,
    '60 ft State Highway', 'Wide glass display, mezzanine storage, 3-phase meter', 'Ground-floor retail showroom minutes from Katpadi junction and VIT campus, offering strong student and commuter footfall.',
    'published', 'verified', 4.6, 3, 110
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-71-img-1', 'image', 'demo/shop_vellore.jpg', '/src/assets/images/commercial_shop_india_1797429063849.jpg', 'shop_vellore.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-72', '10,000 Sq. Ft Commercial Plot on GST Road Chengalpattu', 'Shankar Narayanan', '+91 90000 00072', 'demo-land72@bhoomi.example',
    'TN', 'Tamil Nadu', 'TN-CHENGALPATTU', 'Chengalpattu', 'Guduvancheri', 'Plot 12, GST Road NH-32, Guduvancheri',
    12.8439, 80.0597, 'commercial', 'Commercial Plot / Yard', 10000, 'sq_ft',
    115000, 'monthly', '5 Years', NULL,
    true, 'Borewell', true,
    'NH-32 Six-Lane Frontage', '8 ft compound wall, compacted gravel base, watchman room', 'Prime highway-facing open commercial land ideal for EV charging station, automobile stockyard, drive-in restaurant, or modular warehouse.',
    'published', 'verified', 4.8, 4, 168
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-72-img-1', 'image', 'demo/plot_chengalpattu.jpg', '/src/assets/images/shortcut_warehouse_1797419844582.jpg', 'plot_chengalpattu.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-73', '1,300 Sq. Ft High-Street Shop in Whitefield Bengaluru', 'Ananya Deshpande', '+91 90000 00073', 'demo-land73@bhoomi.example',
    'KA', 'Karnataka', 'KA-BENGALURU_URBAN', 'Bengaluru Urban', 'Whitefield', 'No. 42, Borewell Road, Whitefield, Bengaluru',
    12.9612, 77.7438, 'commercial', 'Retail Shop', 1300, 'sq_ft',
    98000, 'monthly', '3 Years', NULL,
    true, 'BWSSB & Borewell', true,
    '60 ft Wide Main Road', '100% power backup, glass facade, 4 car parking slots', 'Modern ground-floor commercial shop surrounded by premium apartments and IT parks, suitable for cafe, gourmet store, or wellness clinic.',
    'published', 'verified', 4.9, 7, 215
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-73-img-1', 'image', 'demo/shop_bengaluru.jpg', '/src/assets/images/commercial_shop_india_1797429063849.jpg', 'shop_bengaluru.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-74', '6,800 Sq. Ft Cold-Ready Warehouse in Hubballi-Dharwad', 'Veeresh Kulkarni', '+91 90000 00074', 'demo-land74@bhoomi.example',
    'KA', 'Karnataka', 'KA-DHARWAD', 'Dharwad', 'Hubballi', 'Plot 29, Gokul Road Industrial Area, Hubballi',
    15.3617, 75.0849, 'commercial', 'Warehouse & Logistics', 6800, 'sq_ft',
    102000, 'monthly', '5 Years', NULL,
    true, 'Industrial Pipeline', true,
    '50 ft Wide Industrial Road', 'Insulated roofing, loading bay, 24x7 security, weighbridge nearby', 'Regional distribution warehouse near Hubballi airport connecting North Karnataka and Goa corridors, suitable for FMCG or agri-inputs.',
    'published', 'verified', 4.7, 4, 133
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-74-img-1', 'image', 'demo/warehouse_hubballi.jpg', '/src/assets/images/category_commercial_warehouse_1797418581106.jpg', 'warehouse_hubballi.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-75', '5,400 Sq. Ft Highway Logistics Godown in Tumakuru', 'Naveen Kumar B', '+91 90000 00075', 'demo-land75@bhoomi.example',
    'KA', 'Karnataka', 'KA-TUMAKURU', 'Tumakuru', 'Dabaspete Link', 'Sy. No. 78, NH-48 Service Road, Tumakuru',
    13.2856, 77.1478, 'commercial', 'Warehouse & Logistics', 5400, 'sq_ft',
    81000, 'monthly', '3 Years', NULL,
    true, 'Borewell', true,
    'NH-48 Mumbai-Bengaluru Highway', '24 ft clear height, wide turning yard, office cabin', 'Strategic warehouse along NH-48 corridor serving northern Bengaluru and Tumakuru industrial cluster with effortless 32-ft truck entry.',
    'published', 'verified', 4.6, 3, 122
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-75-img-1', 'image', 'demo/warehouse_tumakuru.jpg', '/src/assets/images/shortcut_warehouse_1797419844582.jpg', 'warehouse_tumakuru.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-76', '4,000 Sq. Ft Port-Linked Storage Shed in Mangaluru', 'Roshan D Souza', '+91 90000 00076', 'demo-land76@bhoomi.example',
    'KA', 'Karnataka', 'KA-DAKSHINA_KANNADA', 'Dakshina Kannada', 'Baikampady', 'Plot 63, Baikampady Industrial Area, Mangaluru',
    12.9507, 74.8195, 'commercial', 'Warehouse & Godown', 4000, 'sq_ft',
    76000, 'monthly', '3 Years', NULL,
    true, 'KIADB Water Supply', true,
    '45 ft Concrete Road', 'All-weather canopy, elevated dock, fire safety line', 'Monsoon-proof storage warehouse just 3 km from New Mangalore Port, built for cashew, coffee, marine supplies, or logistics.',
    'published', 'verified', 4.7, 4, 127
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-76-img-1', 'image', 'demo/warehouse_mangaluru.jpg', '/src/assets/images/category_commercial_warehouse_1797418581106.jpg', 'warehouse_mangaluru.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-77', '5,600 Sq. Ft Logistics Hub near Aluva Ernakulam', 'Joseph Varghese', '+91 90000 00077', 'demo-land77@bhoomi.example',
    'KL', 'Kerala', 'KL-ERNAKULAM', 'Ernakulam', 'Aluva', 'Building 11/402, NH-544 Bypass, Aluva',
    10.1076, 76.3516, 'commercial', 'Warehouse & Logistics', 5600, 'sq_ft',
    112000, 'monthly', '3 Years', NULL,
    true, 'KWA Line & Well', true,
    '60 ft Highway Access', '25 ft height, 2 rolling shutters, parking for 6 vans, CCTV', 'Flood-free commercial warehouse positioned between Kochi city and Cochin International Airport for fast e-commerce and retail dispatch.',
    'published', 'verified', 4.8, 5, 159
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-77-img-1', 'image', 'demo/warehouse_kochi.jpg', '/src/assets/images/category_commercial_warehouse_1797418581106.jpg', 'warehouse_kochi.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-78', '1,050 Sq. Ft Ground Floor Retail Shop in Thrissur', 'Sreekumar Menon', '+91 90000 00078', 'demo-land78@bhoomi.example',
    'KL', 'Kerala', 'KL-THRISSUR', 'Thrissur', 'MG Road', 'TC 24/118, West Fort Junction, Thrissur',
    10.5205, 76.2016, 'commercial', 'Retail Shop', 1050, 'sq_ft',
    52000, 'monthly', '3 Years', NULL,
    true, 'Municipal Water', true,
    '50 ft Main Commercial Road', 'Open parking bay, aluminium glass front, washroom', 'Prime road-facing commercial shop near West Fort ideal for supermarket, medical store, footwear showroom, or financial office.',
    'published', 'verified', 4.7, 3, 116
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-78-img-1', 'image', 'demo/shop_thrissur.jpg', '/src/assets/images/commercial_shop_india_1797429063849.jpg', 'shop_thrissur.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-79', '900 Sq. Ft Commercial Shop in Kozhikode Bypass', 'Faisal Rahman', '+91 90000 00079', 'demo-land79@bhoomi.example',
    'KL', 'Kerala', 'KL-KOZHIKODE', 'Kozhikode', 'Thondayad', 'Ward 18, Thondayad Bypass, Kozhikode',
    11.2704, 75.8199, 'commercial', 'Retail Shop', 900, 'sq_ft',
    45000, 'monthly', '3 Years', NULL,
    true, 'Municipal & Borewell', true,
    '60 ft Bypass Service Road', 'Glass storefront, ample frontage parking, generator link', 'Clean, ready-to-fit-out shop along Kozhikode’s growing Thondayad retail belt with easy access to Cyberpark and residential layouts.',
    'published', 'verified', 4.6, 3, 104
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-79-img-1', 'image', 'demo/shop_kozhikode.jpg', '/src/assets/images/commercial_shop_india_1797429063849.jpg', 'shop_kozhikode.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-80', '800 Sq. Ft Retail Showroom in Andheri East Mumbai', 'Rohan Kulkarni', '+91 90000 00080', 'demo-land80@bhoomi.example',
    'MH', 'Maharashtra', 'MH-MUMBAI_SUBURBAN', 'Mumbai Suburban', 'Andheri East', 'Shop 4, Marol Maroshi Road, Andheri East',
    19.1156, 72.8804, 'commercial', 'Retail Shop', 800, 'sq_ft',
    125000, 'monthly', '3 Years', NULL,
    true, 'BMC Municipal Supply', true,
    '60 ft Commercial Road', 'High ceiling (14 ft), washroom, fire NOC, metro 400m', 'High-footfall street-facing shop near Marol Metro station, suited for pharmacy, specialty bakery, bank ATM-branch, or service center.',
    'published', 'verified', 4.8, 6, 224
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-80-img-1', 'image', 'demo/shop_mumbai.jpg', '/src/assets/images/commercial_shop_india_1797429063849.jpg', 'shop_mumbai.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-81', '9,000 Sq. Ft JNPT Corridor Warehouse in Panvel Raigad', 'Milind Sawant', '+91 90000 00081', 'demo-land81@bhoomi.example',
    'MH', 'Maharashtra', 'MH-RAIGAD', 'Raigad', 'Panvel', 'Plot D-8, Taloja-Panvel Highway, Raigad',
    19.0352, 73.1128, 'commercial', 'Warehouse & Logistics', 9000, 'sq_ft',
    215000, 'monthly', '5 Years', NULL,
    true, 'MIDC Water Supply', true,
    '80 ft Heavy Vehicle Road', '32 ft height, 3 loading docks, fire sprinklers, guard room', 'Modern logistics warehouse servicing JNPT port and Mumbai-Pune Expressway with full fire compliance and spacious container yard.',
    'published', 'verified', 4.9, 7, 208
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-81-img-1', 'image', 'demo/warehouse_panvel.jpg', '/src/assets/images/category_commercial_warehouse_1797418581106.jpg', 'warehouse_panvel.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-82', '4,800 Sq. Ft MIDC Warehouse in Chhatrapati Sambhajinagar', 'Prashant Joshi', '+91 90000 00082', 'demo-land82@bhoomi.example',
    'MH', 'Maharashtra', 'MH-CHHATRAPATI_SAMBHAJINAGAR', 'Chhatrapati Sambhajinagar', 'Waluj MIDC', 'Plot K-22, Waluj Industrial Estate',
    19.8396, 75.2429, 'commercial', 'Industrial Warehouse', 4800, 'sq_ft',
    78000, 'monthly', '3 Years', NULL,
    true, 'MIDC Pipeline', true,
    '50 ft MIDC Road', 'RCC office block, 3-phase industrial meter, loading ramp', 'Ready industrial shed inside Waluj MIDC ideal for auto-component warehousing, packaging unit, or Marathwada distribution center.',
    'published', 'verified', 4.7, 3, 118
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-82-img-1', 'image', 'demo/warehouse_waluj.jpg', '/src/assets/images/shortcut_warehouse_1797419844582.jpg', 'warehouse_waluj.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-83', '1,350 Sq. Ft Corner Commercial Shop in Vadodara', 'Bhavesh Mehta', '+91 90000 00083', 'demo-land83@bhoomi.example',
    'GJ', 'Gujarat', 'GJ-VADODARA', 'Vadodara', 'Alkapuri', 'GF-3, RC Dutt Road Link, Alkapuri, Vadodara',
    22.3095, 73.1712, 'commercial', 'Retail Showroom', 1350, 'sq_ft',
    62000, 'monthly', '3 Years', NULL,
    true, 'VMC Municipal Supply', true,
    '60 ft Commercial Avenue', 'Corner glass display, basement parking, pantry, washroom', 'Prestigious Alkapuri ground-floor showroom offering two-side visibility for retail brands, clinics, eyewear, or financial advisory offices.',
    'published', 'verified', 4.8, 5, 151
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-83-img-1', 'image', 'demo/shop_vadodara.jpg', '/src/assets/images/commercial_shop_india_1797429063849.jpg', 'shop_vadodara.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-84', '6,200 Sq. Ft Industrial Godown in Rajkot', 'Hiteshbhai Jadeja', '+91 90000 00084', 'demo-land84@bhoomi.example',
    'GJ', 'Gujarat', 'GJ-RAJKOT', 'Rajkot', 'Metoda GIDC', 'Plot 109, Kalawad Road, Metoda GIDC',
    22.2489, 70.6425, 'commercial', 'Industrial Warehouse', 6200, 'sq_ft',
    92000, 'monthly', '5 Years', NULL,
    true, 'GIDC Water Line', true,
    '50 ft Wide RCC Road', '26 ft roof height, heavy trimix floor, security gate', 'Well-maintained warehouse shed inside Metoda GIDC tailored for engineering goods, hardware stockists, or Saurashtra logistics.',
    'published', 'verified', 4.7, 4, 125
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-84-img-1', 'image', 'demo/warehouse_rajkot.jpg', '/src/assets/images/category_commercial_warehouse_1797418581106.jpg', 'warehouse_rajkot.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-85', '7,000 Sq. Ft Chemical-Safe Storage Warehouse in Bharuch', 'Imran Patel', '+91 90000 00085', 'demo-land85@bhoomi.example',
    'GJ', 'Gujarat', 'GJ-BHARUCH', 'Bharuch', 'Ankleshwar GIDC', 'Plot 514, NH-48 Link, Ankleshwar',
    21.6224, 73.0273, 'commercial', 'Industrial Warehouse', 7000, 'sq_ft',
    118000, 'monthly', '5 Years', NULL,
    true, 'GIDC Industrial Supply', true,
    '60 ft Concrete Road', 'Fire hydrant ring, ventilated bays, weighbridge access', 'Compliant industrial storage facility minutes from NH-48 in Ankleshwar, designed for safe palletized warehousing and distribution.',
    'published', 'verified', 4.8, 4, 139
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-85-img-1', 'image', 'demo/warehouse_bharuch.jpg', '/src/assets/images/shortcut_warehouse_1797419844582.jpg', 'warehouse_bharuch.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-86', '1,500 Sq. Ft Showroom Space in Vaishali Nagar Jaipur', 'Raghavendra Shekhawat', '+91 90000 00086', 'demo-land86@bhoomi.example',
    'RJ', 'Rajasthan', 'RJ-JAIPUR', 'Jaipur', 'Vaishali Nagar', 'Plot B-17, Amrapali Marg, Vaishali Nagar',
    26.9122, 75.7441, 'commercial', 'Retail Showroom', 1500, 'sq_ft',
    78000, 'monthly', '3 Years', NULL,
    true, 'PHED Municipal Line', true,
    '80 ft Main Sector Road', '40 ft frontage, open car parking, DG backup, AC ducting', 'Prominent ground-floor commercial showroom on busy Amrapali Marg, ideal for furniture, home decor, apparel, or cafe franchise.',
    'published', 'verified', 4.9, 6, 179
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-86-img-1', 'image', 'demo/shop_jaipur.jpg', '/src/assets/images/commercial_shop_india_1797429063849.jpg', 'shop_jaipur.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-87', '5,800 Sq. Ft Logistics Warehouse on Jodhpur Bypass', 'Maheshwari Singh Rathore', '+91 90000 00087', 'demo-land87@bhoomi.example',
    'RJ', 'Rajasthan', 'RJ-JODHPUR', 'Jodhpur', 'Basni Phase II', 'Plot E-44, RIICO Basni, Jodhpur',
    26.2389, 72.9998, 'commercial', 'Warehouse & Logistics', 5800, 'sq_ft',
    82000, 'monthly', '3 Years', NULL,
    true, 'RIICO Water Line', true,
    '50 ft RIICO Road', 'Covered loading dock, security cabin, 3-phase supply', 'Spacious RIICO warehouse suited for handicraft export packing, guar gum storage, or Western Rajasthan FMCG distribution.',
    'published', 'verified', 4.6, 3, 108
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-87-img-1', 'image', 'demo/warehouse_jodhpur.jpg', '/src/assets/images/category_commercial_warehouse_1797418581106.jpg', 'warehouse_jodhpur.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-88', '1,150 Sq. Ft Commercial Shop in Fatehpura Udaipur', 'Devika Kothari', '+91 90000 00088', 'demo-land88@bhoomi.example',
    'RJ', 'Rajasthan', 'RJ-UDAIPUR', 'Udaipur', 'Fatehpura', 'Shop 9, New Fatehpura Circle, Udaipur',
    24.6027, 73.6884, 'commercial', 'Retail Shop', 1150, 'sq_ft',
    54000, 'monthly', '3 Years', NULL,
    true, 'Municipal Water', true,
    '60 ft Main Circle Road', 'Marble flooring, glass facade, 2- & 4-wheeler parking', 'Elegant ground-floor retail space in upscale Fatehpura, well positioned for boutique retail, organic cafe, or travel services.',
    'published', 'verified', 4.8, 4, 130
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-88-img-1', 'image', 'demo/shop_udaipur.jpg', '/src/assets/images/commercial_shop_india_1797429063849.jpg', 'shop_udaipur.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-89', '5,000 Sq. Ft Distribution Godown in Govindpura Bhopal', 'Alok Tiwari', '+91 90000 00089', 'demo-land89@bhoomi.example',
    'MP', 'Madhya Pradesh', 'MP-BHOPAL', 'Bhopal', 'Govindpura', 'Sector H, Govindpura Industrial Area, Bhopal',
    23.2579, 77.4564, 'commercial', 'Warehouse & Godown', 5000, 'sq_ft',
    75000, 'monthly', '3 Years', NULL,
    true, 'Municipal & Borewell', true,
    '45 ft BT Road', '24 ft height, office cabin, washrooms, fenced yard', 'Central Bhopal warehouse with quick access to Hoshangabad Road and railway goods shed, ideal for pharma and consumer goods.',
    'published', 'verified', 4.7, 4, 120
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-89-img-1', 'image', 'demo/warehouse_bhopal.jpg', '/src/assets/images/shortcut_warehouse_1797419844582.jpg', 'warehouse_bhopal.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-90', '1,200 Sq. Ft Market Road Shop in City Centre Gwalior', 'Nidhi Shrivastava', '+91 90000 00090', 'demo-land90@bhoomi.example',
    'MP', 'Madhya Pradesh', 'MP-GWALIOR', 'Gwalior', 'City Centre', 'Plot 33, Patel Nagar Main Road, Gwalior',
    26.2054, 78.1992, 'commercial', 'Retail Shop', 1200, 'sq_ft',
    49000, 'monthly', '3 Years', NULL,
    true, 'Municipal Line', true,
    '60 ft Sector Road', 'Front parking, vitrified tiles, 3-phase power, washroom', 'Well-lit commercial retail outlet in prime City Centre locality suited for coaching center reception, clinic, or branded retail.',
    'published', 'verified', 4.6, 3, 101
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-90-img-1', 'image', 'demo/shop_gwalior.jpg', '/src/assets/images/commercial_shop_india_1797429063849.jpg', 'shop_gwalior.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-91', '8,500 Sq. Ft Grade-A Logistics Park Unit in Gurugram', 'Vikramaditya Rao', '+91 90000 00091', 'demo-land91@bhoomi.example',
    'HR', 'Haryana', 'HR-GURUGRAM', 'Gurugram', 'Bilaspur NH-48', 'Block C, Bilaspur-Tauru Road, Gurugram',
    28.2932, 76.8901, 'commercial', 'Warehouse & Logistics', 8500, 'sq_ft',
    212000, 'monthly', '5 Years', NULL,
    true, 'Borewell & STP', true,
    '100 ft Logistics Park Road', '36 ft ridge height, 3 docks, sprinkler system, CCTV, guard', 'Institutional-grade warehouse in NCR’s busiest NH-48 Bilaspur logistics cluster, ideal for 3PL, retail fulfillment, and cold-chain.',
    'published', 'verified', 4.9, 7, 219
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-91-img-1', 'image', 'demo/warehouse_gurugram.jpg', '/src/assets/images/category_commercial_warehouse_1797418581106.jpg', 'warehouse_gurugram.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-92', '6,000 Sq. Ft Industrial Warehouse in Faridabad', 'Sanjeev Bhatia', '+91 90000 00092', 'demo-land92@bhoomi.example',
    'HR', 'Haryana', 'HR-FARIDABAD', 'Faridabad', 'Ballabgarh', 'Sector 59, HSIIDC Industrial Area, Faridabad',
    28.3168, 77.3095, 'commercial', 'Industrial Warehouse', 6000, 'sq_ft',
    126000, 'monthly', '5 Years', NULL,
    true, 'HSIIDC Pipeline', true,
    '60 ft Concrete Road', '28 ft height, crane beam ready, DG room, office block', 'Clean industrial warehouse in Sector 59 with direct access to NH-19 and Delhi-Mumbai Expressway interchange.',
    'published', 'verified', 4.7, 4, 144
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-92-img-1', 'image', 'demo/warehouse_faridabad.jpg', '/src/assets/images/shortcut_warehouse_1797419844582.jpg', 'warehouse_faridabad.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-93', '7,200 Sq. Ft E-Commerce Warehouse in Ghaziabad', 'Manish Agarwal', '+91 90000 00093', 'demo-land93@bhoomi.example',
    'UP', 'Uttar Pradesh', 'UP-GHAZIABAD', 'Ghaziabad', 'Sahibabad Site IV', 'Plot 21, Industrial Area Site IV, Sahibabad',
    28.6694, 77.3502, 'commercial', 'Warehouse & Logistics', 7200, 'sq_ft',
    158000, 'monthly', '3 Years', NULL,
    true, 'UPSIDC Water Supply', true,
    '60 ft Wide Road', 'Raised dock, 25 ft height, LED high-bay lights, fire NOC', 'Strategically placed 15 minutes from East Delhi border for rapid NCR last-mile dispatch, dark-store operations, or FMCG storage.',
    'published', 'verified', 4.8, 5, 163
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-93-img-1', 'image', 'demo/warehouse_ghaziabad.jpg', '/src/assets/images/category_commercial_warehouse_1797418581106.jpg', 'warehouse_ghaziabad.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-94', '1,100 Sq. Ft Main Road Shop in Kanpur Nagar', 'Ritu Tripathi', '+91 90000 00094', 'demo-land94@bhoomi.example',
    'UP', 'Uttar Pradesh', 'UP-KANPUR_NAGAR', 'Kanpur Nagar', 'Swaroop Nagar', '7/142, Khalasi Line, Swaroop Nagar, Kanpur',
    26.4844, 80.3176, 'commercial', 'Retail Shop', 1100, 'sq_ft',
    58000, 'monthly', '3 Years', NULL,
    true, 'Jal Nigam Supply', true,
    '50 ft Commercial Road', 'Glass entrance, parking lane, inverter wiring, washroom', 'Busy retail space in upscale Swaroop Nagar surrounded by hospitals and residences, ideal for diagnostics, pharmacy, or apparel store.',
    'published', 'verified', 4.7, 4, 123
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-94-img-1', 'image', 'demo/shop_kanpur.jpg', '/src/assets/images/commercial_shop_india_1797429063849.jpg', 'shop_kanpur.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-95', '1,000 Sq. Ft Commercial Retail Shop in Sigra Varanasi', 'Abhishek Pandey', '+91 90000 00095', 'demo-land95@bhoomi.example',
    'UP', 'Uttar Pradesh', 'UP-VARANASI', 'Varanasi', 'Sigra', 'D-59/103, Rathyatra-Sigra Road, Varanasi',
    25.3106, 82.9896, 'commercial', 'Retail Shop', 1000, 'sq_ft',
    60000, 'monthly', '3 Years', NULL,
    true, 'Municipal Line', true,
    '60 ft Main Road', 'Wide signage space, rolling shutter, glass door, washroom', 'High-visibility ground-floor shop on one of Varanasi’s most active commercial stretches, suitable for textiles, electronics, or cafe.',
    'published', 'verified', 4.8, 4, 137
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-95-img-1', 'image', 'demo/shop_varanasi.jpg', '/src/assets/images/commercial_shop_india_1797429063849.jpg', 'shop_varanasi.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-96', '4,600 Sq. Ft Highway Commercial Warehouse in Jalandhar', 'Gurpreet Singh Gill', '+91 90000 00096', 'demo-land96@bhoomi.example',
    'PB', 'Punjab', 'PB-JALANDHAR', 'Jalandhar', 'Focal Point', 'Plot C-48, GT Road Focal Point, Jalandhar',
    31.3679, 75.5912, 'commercial', 'Warehouse & Logistics', 4600, 'sq_ft',
    74000, 'monthly', '3 Years', NULL,
    true, 'PSIEC Supply', true,
    '50 ft Wide Road off NH-44', '24 ft clear height, loading apron, office room, 3-phase', 'Well-connected GT Road warehouse in Jalandhar Focal Point serving Doaba retail distribution, sports goods, and agri-equipment.',
    'published', 'verified', 4.7, 3, 112
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-96-img-1', 'image', 'demo/warehouse_jalandhar.jpg', '/src/assets/images/shortcut_warehouse_1797419844582.jpg', 'warehouse_jalandhar.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-97', '1,200 Sq. Ft Retail Showroom in Salt Lake Kolkata', 'Subhajit Chatterjee', '+91 90000 00097', 'demo-land97@bhoomi.example',
    'WB', 'West Bengal', 'WB-NORTH_24_PARGANAS', 'North 24 Parganas', 'Salt Lake Sector I', 'CF-21, Bidhannagar Main Road, Kolkata',
    22.5892, 88.4146, 'commercial', 'Retail Showroom', 1200, 'sq_ft',
    72000, 'monthly', '3 Years', NULL,
    true, 'Municipal Supply', true,
    '60 ft Avenue', 'Full glass front, AC split lines, parking, security', 'Prime ground-floor showroom space in Bidhannagar with strong neighborhood density and metro proximity for clinics, banks, or retail.',
    'published', 'verified', 4.8, 5, 156
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-97-img-1', 'image', 'demo/shop_kolkata.jpg', '/src/assets/images/commercial_shop_india_1797429063849.jpg', 'shop_kolkata.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-98', '5,200 Sq. Ft Warehouse near NH-16 Bhubaneswar', 'Soumya Ranjan Das', '+91 90000 00098', 'demo-land98@bhoomi.example',
    'OD', 'Odisha', 'OD-KHORDHA', 'Khordha', 'Bhubaneswar', 'Plot 14, Pahala-NH-16 Corridor, Khordha',
    20.3408, 85.8856, 'commercial', 'Warehouse & Logistics', 5200, 'sq_ft',
    84000, 'monthly', '3 Years', NULL,
    true, 'Borewell', true,
    'NH-16 Twin City Highway', 'Elevated platform, 26 ft ceiling, office cabin, CCTV', 'Positioned midway between Bhubaneswar and Cuttack on NH-16, offering rapid reach across coastal Odisha for distribution fleets.',
    'published', 'verified', 4.7, 4, 128
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-98-img-1', 'image', 'demo/warehouse_bhubaneswar.jpg', '/src/assets/images/category_commercial_warehouse_1797418581106.jpg', 'warehouse_bhubaneswar.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-99', '4,400 Sq. Ft Logistics Warehouse in Raipur Ring Road', 'Pankaj Agrawal', '+91 90000 00099', 'demo-land99@bhoomi.example',
    'CG', 'Chhattisgarh', 'CG-RAIPUR', 'Raipur', 'Urla-Bhanpuri', 'Plot 72, Ring Road No. 2, Bhanpuri, Raipur',
    21.3009, 81.6378, 'commercial', 'Warehouse & Logistics', 4400, 'sq_ft',
    66000, 'monthly', '3 Years', NULL,
    true, 'Borewell & Tank', true,
    '60 ft Ring Road Service Lane', 'Heavy concrete floor, 24 ft height, guard room, parking', 'Clean commercial godown right off Raipur Ring Road No. 2, ideal for central India FMCG, electricals, or hardware distribution.',
    'published', 'verified', 4.6, 3, 106
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-99-img-1', 'image', 'demo/warehouse_raipur.jpg', '/src/assets/images/shortcut_warehouse_1797419844582.jpg', 'warehouse_raipur.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;

WITH upserted AS (
  INSERT INTO public.land_listings (
    owner_id, is_demo, demo_key, title, owner_name, contact_number, email,
    state_id, state_name, district_id, district_name, city_village, full_address,
    latitude, longitude, land_type, intended_usage, land_area, area_unit,
    rental_price, payment_frequency, rental_duration, soil_type,
    water_availability, water_source, electricity_availability,
    road_accessibility, additional_facilities, description,
    status, verification_status, average_rating, review_count, view_count
  ) VALUES (
    NULL, TRUE, 'demo-bhoomi-100', '1,000 Sq. Ft Corner Retail Shop in Sector 17 Link Chandigarh', 'Harpreet Kaur Bedi', '+91 90000 00100', 'demo-land100@bhoomi.example',
    'CH', 'Chandigarh', 'CH-CHANDIGARH', 'Chandigarh', 'Sector 22', 'SCO 118, Sector 22-B Market, Chandigarh',
    30.7333, 76.7745, 'commercial', 'Retail Showroom', 1000, 'sq_ft',
    95000, 'monthly', '3 Years', NULL,
    true, 'MC Chandigarh Supply', true,
    '60 ft Market Boulevard', 'Veranda frontage, public parking lot, AC ducting, washroom', 'Landmark ground-floor SCO showroom in Chandigarh’s iconic Sector 22 market with brisk daily shopper traffic and planned parking.',
    'published', 'verified', 4.9, 6, 192
  )
  ON CONFLICT (demo_key) DO UPDATE SET
    owner_id = NULL,
    is_demo = TRUE,
    title = EXCLUDED.title,
    owner_name = EXCLUDED.owner_name,
    contact_number = EXCLUDED.contact_number,
    email = EXCLUDED.email,
    state_id = EXCLUDED.state_id,
    state_name = EXCLUDED.state_name,
    district_id = EXCLUDED.district_id,
    district_name = EXCLUDED.district_name,
    city_village = EXCLUDED.city_village,
    full_address = EXCLUDED.full_address,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    land_type = EXCLUDED.land_type,
    intended_usage = EXCLUDED.intended_usage,
    land_area = EXCLUDED.land_area,
    area_unit = EXCLUDED.area_unit,
    rental_price = EXCLUDED.rental_price,
    payment_frequency = EXCLUDED.payment_frequency,
    rental_duration = EXCLUDED.rental_duration,
    soil_type = EXCLUDED.soil_type,
    water_availability = EXCLUDED.water_availability,
    water_source = EXCLUDED.water_source,
    electricity_availability = EXCLUDED.electricity_availability,
    road_accessibility = EXCLUDED.road_accessibility,
    additional_facilities = EXCLUDED.additional_facilities,
    description = EXCLUDED.description,
    status = 'published',
    verification_status = EXCLUDED.verification_status
  WHERE public.land_listings.is_demo = TRUE
  RETURNING id
)
INSERT INTO public.land_media (
  listing_id, owner_id, is_demo, demo_key, media_type, storage_path, public_url, file_name, mime_type, size_bytes, sort_order
)
SELECT
  upserted.id, NULL, TRUE, 'demo-bhoomi-100-img-1', 'image', 'demo/shop_chandigarh.jpg', '/src/assets/images/commercial_shop_india_1797429063849.jpg', 'shop_chandigarh.jpg', 'image/jpeg', 150000, 0
FROM upserted
ON CONFLICT (demo_key) DO UPDATE SET
  listing_id = EXCLUDED.listing_id,
  public_url = EXCLUDED.public_url,
  file_name = EXCLUDED.file_name,
  is_demo = TRUE;
