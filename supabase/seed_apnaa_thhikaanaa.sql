-- ==============================================================================
-- Optional Seed: Apnaa Thhikaanaa (/r/apnaa-thhikaanaa)
-- Run this in Supabase SQL Editor AFTER running migrations 001, 002, and 003.
-- Replace google_review_url with your exact "Ask for reviews" link from Google
-- Business Profile (e.g. https://g.page/r/YOUR_CODE/review).
-- ==============================================================================

DO $$
DECLARE
  v_restaurant_id uuid;
  v_cat_south uuid;
  v_cat_pav_bhaji uuid;
  v_cat_chinese uuid;
  v_cat_beverages uuid;
BEGIN
  INSERT INTO public.restaurants (
    name,
    slug,
    description,
    google_review_url,
    default_language
  )
  VALUES (
    'Apnaa Thhikaanaa',
    'apnaa-thhikaanaa',
    'Pure Veg South Indian, Mumbai Pav Bhaji & Indo-Chinese • SV Road, Dahisar East',
    'https://www.google.com/maps/search/?api=1&query=Apnaa+Thhikaanaa+SV+Road+Dahisar+East+Mumbai',
    'hinglish'
  )
  ON CONFLICT (slug) DO NOTHING;

  SELECT id INTO v_restaurant_id
  FROM public.restaurants
  WHERE slug = 'apnaa-thhikaanaa';

  -- Only seed menu categories/items if this restaurant currently has none
  IF NOT EXISTS (
    SELECT 1 FROM public.menu_categories WHERE restaurant_id = v_restaurant_id
  ) THEN
    INSERT INTO public.menu_categories (restaurant_id, name, display_order)
    VALUES (v_restaurant_id, 'South Indian Specials', 1)
    RETURNING id INTO v_cat_south;

    INSERT INTO public.menu_categories (restaurant_id, name, display_order)
    VALUES (v_restaurant_id, 'Pav Bhaji & Fast Food', 2)
    RETURNING id INTO v_cat_pav_bhaji;

    INSERT INTO public.menu_categories (restaurant_id, name, display_order)
    VALUES (v_restaurant_id, 'Indo-Chinese', 3)
    RETURNING id INTO v_cat_chinese;

    INSERT INTO public.menu_categories (restaurant_id, name, display_order)
    VALUES (v_restaurant_id, 'Beverages & Desserts', 4)
    RETURNING id INTO v_cat_beverages;

    INSERT INTO public.menu_items (restaurant_id, category_id, name, description, is_active, display_order)
    VALUES
      (v_restaurant_id, v_cat_south, 'Masala Dosa', 'Crisp golden dosa stuffed with spiced potato bhaji, served with sambar & chutneys', true, 1),
      (v_restaurant_id, v_cat_south, 'Mysore Masala Dosa', 'Fiery red chutney spread inside a crisp dosa with potato masala', true, 2),
      (v_restaurant_id, v_cat_south, 'Idli Vada Sambar', 'Steamed soft idlis paired with crispy medu vada and piping hot sambar', true, 3),
      (v_restaurant_id, v_cat_south, 'Onion Tomato Uttapam', 'Thick savory pancake topped with caramelized onions, tomatoes, and coriander', true, 4),
      (v_restaurant_id, v_cat_south, 'Manchurian Dosa', 'Street-style fusion dosa tossed with crispy veg manchurian and sauces', true, 5),

      (v_restaurant_id, v_cat_pav_bhaji, 'Butter Pav Bhaji', 'Classic Mumbai-style mashed vegetable bhaji topped with butter and toasted pav', true, 1),
      (v_restaurant_id, v_cat_pav_bhaji, 'Masala Pav', 'Toasted pav tossed on the tawa with spiced onion-tomato masala', true, 2),
      (v_restaurant_id, v_cat_pav_bhaji, 'Tawa Pulao', 'Fragrant spiced basmati rice tossed on the pav bhaji tawa with fresh veggies', true, 3),

      (v_restaurant_id, v_cat_chinese, 'Paneer Chilly', 'Wok-tossed cottage cheese cubes with bell peppers, garlic, and soy-chilli glaze', true, 1),
      (v_restaurant_id, v_cat_chinese, 'Veg Manchurian', 'Crispy vegetable balls simmered in savory garlic-soy gravy or dry toss', true, 2),
      (v_restaurant_id, v_cat_chinese, 'Schezwan Fried Rice', 'Smoky wok-tossed rice with house-style spicy schezwan sauce', true, 3),

      (v_restaurant_id, v_cat_beverages, 'Filter Coffee', 'Aromatic South Indian filter coffee served frothy and hot', true, 1),
      (v_restaurant_id, v_cat_beverages, 'Masala Chaas', 'Chilled spiced buttermilk with roasted cumin and mint', true, 2);
  END IF;
END $$;
