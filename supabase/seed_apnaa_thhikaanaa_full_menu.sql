-- ==============================================================================
-- Apnaa Thhikaanaa Full PDF Menu, Custom Theme & Outlet Card Seed
-- Run AFTER 008_custom_themes_and_menu_pricing.sql in Supabase SQL Editor.
-- Safe to re-run: preserves restaurant ID, owner logins, past sessions & QR stats.
-- ==============================================================================

DO $$
DECLARE
  v_restaurant_id uuid;
  v_quick uuid;
  v_dosa uuid;
  v_special_dosa uuid;
  v_mumbai uuid;
  v_addons uuid;
  v_fasting uuid;
  v_sandwich uuid;
  v_lunch uuid;
  v_pizza uuid;
  v_soup uuid;
  v_starters uuid;
  v_main uuid;
  v_rice uuid;
  v_noodles uuid;
  v_juice uuid;
  v_milkshake uuid;
  v_falooda uuid;
  v_beverages uuid;
  v_icecream uuid;
BEGIN
  INSERT INTO public.restaurants (
    name,
    slug,
    logo_url,
    description,
    google_review_url,
    default_language
  )
  VALUES (
    'Apnaa Thhikaanaa',
    'apnaa-thhikaanaa',
    '/images/apnaa/logo.svg',
    'Fast Food Restaurant • Managed By Vasant Sagar Restaurant, Nariman Point (Since 2000)',
    'https://g.page/r/CeMBa4QMhN3gEAI/review',
    'hinglish'
  )
  ON CONFLICT (slug) DO NOTHING;

  SELECT id INTO v_restaurant_id
  FROM public.restaurants
  WHERE slug = 'apnaa-thhikaanaa';

  UPDATE public.restaurants
  SET
    name = 'Apnaa Thhikaanaa',
    logo_url = COALESCE(NULLIF(logo_url, ''), '/images/apnaa/logo.svg'),
    description = 'Managed By Vasant Sagar Restaurant, Nariman Point (Since 2000)',
    google_review_url = COALESCE(NULLIF(google_review_url, ''), 'https://g.page/r/CeMBa4QMhN3gEAI/review'),
    theme_preset = 'mustard_green',
    theme_config = jsonb_build_object(
      'subtitleBadge', 'Fast Food Restaurant',
      'managedBy', 'Managed By Vasant Sagar Restaurant, Nariman Point (Since 2000)',
      'deliveryLabel', 'Call for FREE Home Delivery',
      'heroImages', jsonb_build_array(
        '/images/apnaa/masala-dosa.jpg',
        '/images/apnaa/pav-bhaji.jpg',
        '/images/apnaa/steam-idli.jpg',
        '/images/apnaa/medu-wada.jpg'
      )
    ),
    phone = '8591604747',
    timings = '08:00 AM to 11:30 PM',
    address = 'Shop No.1, Northern Supremous, Off. S.V. Road, Opp. Northern Heights, Dahisar East, Mumbai - 400068',
    highlights_badges = ARRAY['Pure Veg', 'Jain Food Available', 'Free Home Delivery'],
    footer_notes = ARRAY[
      'Orders cannot be cancelled once placed.',
      'All rates are inclusive of tax.',
      'We use Refined Oil, Ghee & Amul Butter only.',
      'Eat Healthy, Stay Healthy.'
    ]
  WHERE id = v_restaurant_id;

  -- Clean replace menu categories & dishes for Apnaa Thhikaanaa while preserving QR events & sessions
  DELETE FROM public.menu_items WHERE restaurant_id = v_restaurant_id;
  DELETE FROM public.menu_categories WHERE restaurant_id = v_restaurant_id;

  INSERT INTO public.menu_categories (restaurant_id, name, display_order) VALUES (v_restaurant_id, 'Quick Bite''s', 1) RETURNING id INTO v_quick;
  INSERT INTO public.menu_categories (restaurant_id, name, display_order) VALUES (v_restaurant_id, 'Dosa & Uttapam Treat', 2) RETURNING id INTO v_dosa;
  INSERT INTO public.menu_categories (restaurant_id, name, display_order) VALUES (v_restaurant_id, 'Special Dosa', 3) RETURNING id INTO v_special_dosa;
  INSERT INTO public.menu_categories (restaurant_id, name, display_order) VALUES (v_restaurant_id, 'Mumbai''s Favourite', 4) RETURNING id INTO v_mumbai;
  INSERT INTO public.menu_categories (restaurant_id, name, display_order) VALUES (v_restaurant_id, 'Add On''s', 5) RETURNING id INTO v_addons;
  INSERT INTO public.menu_categories (restaurant_id, name, display_order) VALUES (v_restaurant_id, 'Fasting Items', 6) RETURNING id INTO v_fasting;
  INSERT INTO public.menu_categories (restaurant_id, name, display_order) VALUES (v_restaurant_id, 'Sandwich', 7) RETURNING id INTO v_sandwich;
  INSERT INTO public.menu_categories (restaurant_id, name, display_order) VALUES (v_restaurant_id, 'Lunch Munch (12 PM – 4 PM)', 8) RETURNING id INTO v_lunch;
  INSERT INTO public.menu_categories (restaurant_id, name, display_order) VALUES (v_restaurant_id, 'Oven Fresh', 9) RETURNING id INTO v_pizza;
  INSERT INTO public.menu_categories (restaurant_id, name, display_order) VALUES (v_restaurant_id, 'Chinese Soup', 10) RETURNING id INTO v_soup;
  INSERT INTO public.menu_categories (restaurant_id, name, display_order) VALUES (v_restaurant_id, 'Starters', 11) RETURNING id INTO v_starters;
  INSERT INTO public.menu_categories (restaurant_id, name, display_order) VALUES (v_restaurant_id, 'Main Course', 12) RETURNING id INTO v_main;
  INSERT INTO public.menu_categories (restaurant_id, name, display_order) VALUES (v_restaurant_id, 'Rice', 13) RETURNING id INTO v_rice;
  INSERT INTO public.menu_categories (restaurant_id, name, display_order) VALUES (v_restaurant_id, 'Veg Chinese Noodles', 14) RETURNING id INTO v_noodles;
  INSERT INTO public.menu_categories (restaurant_id, name, display_order) VALUES (v_restaurant_id, 'Juice', 15) RETURNING id INTO v_juice;
  INSERT INTO public.menu_categories (restaurant_id, name, display_order) VALUES (v_restaurant_id, 'Milk Shake', 16) RETURNING id INTO v_milkshake;
  INSERT INTO public.menu_categories (restaurant_id, name, display_order) VALUES (v_restaurant_id, 'Falooda & Fruit Desserts', 17) RETURNING id INTO v_falooda;
  INSERT INTO public.menu_categories (restaurant_id, name, display_order) VALUES (v_restaurant_id, 'Hot & Other Beverages', 18) RETURNING id INTO v_beverages;
  INSERT INTO public.menu_categories (restaurant_id, name, display_order) VALUES (v_restaurant_id, 'Ice Cream', 19) RETURNING id INTO v_icecream;

  -- Quick Bite's
  INSERT INTO public.menu_items (restaurant_id, category_id, name, price_label, dietary_tag, is_popular, image_url, is_active, display_order) VALUES
    (v_restaurant_id, v_quick, 'Upma', '60', 'veg', false, '/images/apnaa/misal-pav.jpg', true, 1),
    (v_restaurant_id, v_quick, 'Pineapple Sheera', '60', 'veg', false, '/images/apnaa/misal-pav.jpg', true, 2),
    (v_restaurant_id, v_quick, 'Misal Pav', '80', 'veg', false, '/images/apnaa/misal-pav.jpg', true, 3),
    (v_restaurant_id, v_quick, 'Steam Idli', '65', 'veg', true, '/images/apnaa/steam-idli.jpg', true, 4),
    (v_restaurant_id, v_quick, 'Butter Idli', '90', 'veg', false, '/images/apnaa/steam-idli.jpg', true, 5),
    (v_restaurant_id, v_quick, 'Podi Idli', '100', 'veg', false, '/images/apnaa/steam-idli.jpg', true, 6),
    (v_restaurant_id, v_quick, 'Medu Wada', '80', 'veg', true, '/images/apnaa/medu-wada.jpg', true, 7),
    (v_restaurant_id, v_quick, 'Idli Wada', '75', 'veg', false, '/images/apnaa/steam-idli.jpg', true, 8),
    (v_restaurant_id, v_quick, 'Dahi Idli', '100', 'veg', false, '/images/apnaa/steam-idli.jpg', true, 9),
    (v_restaurant_id, v_quick, 'Dahi Wada', '110', 'veg', false, '/images/apnaa/medu-wada.jpg', true, 10);

  -- Dosa & Uttapam Treat
  INSERT INTO public.menu_items (restaurant_id, category_id, name, price_label, dietary_tag, is_popular, image_url, is_active, display_order) VALUES
    (v_restaurant_id, v_dosa, 'Sada Dosa', '70', 'veg', false, '/images/apnaa/masala-dosa.jpg', true, 1),
    (v_restaurant_id, v_dosa, 'Masala Dosa', '80', 'veg', true, '/images/apnaa/masala-dosa.jpg', true, 2),
    (v_restaurant_id, v_dosa, 'Butter Sada Dosa', '95', 'veg', false, '/images/apnaa/masala-dosa.jpg', true, 3),
    (v_restaurant_id, v_dosa, 'Butter Masala Dosa', '110', 'veg', true, '/images/apnaa/masala-dosa.jpg', true, 4),
    (v_restaurant_id, v_dosa, 'Cheese Sada Dosa', '130', 'veg', false, '/images/apnaa/masala-dosa.jpg', true, 5),
    (v_restaurant_id, v_dosa, 'Cheese Masala Dosa', '150', 'veg', true, '/images/apnaa/masala-dosa.jpg', true, 6),
    (v_restaurant_id, v_dosa, 'Paper Sada Dosa', '170', 'veg', false, '/images/apnaa/masala-dosa.jpg', true, 7),
    (v_restaurant_id, v_dosa, 'Butter Paper Sada Dosa', '200', 'veg', false, '/images/apnaa/masala-dosa.jpg', true, 8),
    (v_restaurant_id, v_dosa, 'Cheese Paper Sada Dosa', '270', 'veg', false, '/images/apnaa/masala-dosa.jpg', true, 9),
    (v_restaurant_id, v_dosa, 'Paper Masala Dosa', '220', 'veg', false, '/images/apnaa/masala-dosa.jpg', true, 10),
    (v_restaurant_id, v_dosa, 'Butter Paper Masala Dosa', '250', 'veg', false, '/images/apnaa/masala-dosa.jpg', true, 11),
    (v_restaurant_id, v_dosa, 'Cheese Paper Masala Dosa', '300', 'veg', false, '/images/apnaa/masala-dosa.jpg', true, 12),
    (v_restaurant_id, v_dosa, 'Mysore Sada Dosa', '100', 'veg', false, '/images/apnaa/masala-dosa.jpg', true, 13),
    (v_restaurant_id, v_dosa, 'Mysore Masala Dosa', '120', 'veg', true, '/images/apnaa/masala-dosa.jpg', true, 14),
    (v_restaurant_id, v_dosa, 'Rava Sada Dosa', '100', 'veg', false, '/images/apnaa/masala-dosa.jpg', true, 15),
    (v_restaurant_id, v_dosa, 'Rava Masala Dosa', '130', 'veg', false, '/images/apnaa/masala-dosa.jpg', true, 16),
    (v_restaurant_id, v_dosa, 'Onion Rava Sada', null, 'veg', false, '/images/apnaa/masala-dosa.jpg', true, 17),
    (v_restaurant_id, v_dosa, 'Onion Rava Masala Dosa', '150', 'veg', false, '/images/apnaa/masala-dosa.jpg', true, 18),
    (v_restaurant_id, v_dosa, 'Garlic Sada Dosa', '120', 'veg', false, '/images/apnaa/masala-dosa.jpg', true, 19),
    (v_restaurant_id, v_dosa, 'Garlic Masala Dosa', '140', 'veg', false, '/images/apnaa/masala-dosa.jpg', true, 20),
    (v_restaurant_id, v_dosa, 'Schezwan Sada Dosa', '120', 'veg', false, '/images/apnaa/masala-dosa.jpg', true, 21),
    (v_restaurant_id, v_dosa, 'Schezwan Masala Dosa', '140', 'veg', false, '/images/apnaa/masala-dosa.jpg', true, 22),
    (v_restaurant_id, v_dosa, 'Pav Bhaji Dosa', '160', 'veg', false, '/images/apnaa/masala-dosa.jpg', true, 23),
    (v_restaurant_id, v_dosa, 'Uttapam', '90', 'veg', false, '/images/apnaa/masala-dosa.jpg', true, 24),
    (v_restaurant_id, v_dosa, 'Masala Uttapam', '110', 'veg', false, '/images/apnaa/masala-dosa.jpg', true, 25),
    (v_restaurant_id, v_dosa, 'Onion Uttapam', '110', 'veg', false, '/images/apnaa/masala-dosa.jpg', true, 26),
    (v_restaurant_id, v_dosa, 'Tomato Uttapam', '110', 'veg', false, '/images/apnaa/masala-dosa.jpg', true, 27),
    (v_restaurant_id, v_dosa, 'Tomato Onion Uttapam', '120', 'veg', false, '/images/apnaa/masala-dosa.jpg', true, 28),
    (v_restaurant_id, v_dosa, 'Paneer Uttapam', '140', 'veg', false, '/images/apnaa/masala-dosa.jpg', true, 29);

  -- Special Dosa
  INSERT INTO public.menu_items (restaurant_id, category_id, name, price_label, dietary_tag, description, image_url, is_active, display_order) VALUES
    (v_restaurant_id, v_special_dosa, 'Paneer Chilly Dosa', '200', 'veg', 'Add-on Butter & Cheese / Paneer ₹35 / ₹50', '/images/apnaa/masala-dosa.jpg', true, 1),
    (v_restaurant_id, v_special_dosa, 'Manchurian Dosa', '180', 'veg', null, '/images/apnaa/masala-dosa.jpg', true, 2),
    (v_restaurant_id, v_special_dosa, 'Cheesy Noodle Dosa', '180', 'veg', null, '/images/apnaa/masala-dosa.jpg', true, 3),
    (v_restaurant_id, v_special_dosa, 'Dhaniya Mirch Dosa', '120', 'veg', null, '/images/apnaa/masala-dosa.jpg', true, 4),
    (v_restaurant_id, v_special_dosa, 'Spring Dosa', '180', 'veg', null, '/images/apnaa/masala-dosa.jpg', true, 5),
    (v_restaurant_id, v_special_dosa, 'Noodles Dosa', '170', 'veg', null, '/images/apnaa/masala-dosa.jpg', true, 6);

  -- Mumbai's Favourite
  INSERT INTO public.menu_items (restaurant_id, category_id, name, price_label, dietary_tag, is_popular, image_url, is_active, display_order) VALUES
    (v_restaurant_id, v_mumbai, 'Pav Bhaji', '160', 'veg', true, '/images/apnaa/pav-bhaji.jpg', true, 1),
    (v_restaurant_id, v_mumbai, 'Jain Pav Bhaji', '170', 'jain', true, '/images/apnaa/pav-bhaji.jpg', true, 2),
    (v_restaurant_id, v_mumbai, 'Khada Pav Bhaji', '180', 'veg', false, '/images/apnaa/pav-bhaji.jpg', true, 3),
    (v_restaurant_id, v_mumbai, 'Spl. Pav Bhaji', '220', 'veg', true, '/images/apnaa/bhaji-platter.jpg', true, 4),
    (v_restaurant_id, v_mumbai, 'Only Bhaji', '130', 'veg', false, '/images/apnaa/pav-bhaji.jpg', true, 5),
    (v_restaurant_id, v_mumbai, 'Masala Pav', '130', 'veg', true, '/images/apnaa/masala-pav.jpg', true, 6),
    (v_restaurant_id, v_mumbai, 'Tawa Pulav', '175', 'veg', false, '/images/apnaa/veg-thali.svg', true, 7),
    (v_restaurant_id, v_mumbai, 'Tawa Idli', '150', 'veg', false, '/images/apnaa/steam-idli.jpg', true, 8),
    (v_restaurant_id, v_mumbai, 'Extra Butter Pav', '20', 'veg', false, '/images/apnaa/bhaji-platter.jpg', true, 9),
    (v_restaurant_id, v_mumbai, 'Kadak Pav', '20', 'veg', false, '/images/apnaa/bhaji-platter.jpg', true, 10);

  -- Add On's
  INSERT INTO public.menu_items (restaurant_id, category_id, name, price_label, dietary_tag, image_url, is_active, display_order) VALUES
    (v_restaurant_id, v_addons, 'Cheese', '50', 'veg', '/images/apnaa/bhaji-platter.jpg', true, 1),
    (v_restaurant_id, v_addons, 'Paneer', '50', 'veg', '/images/apnaa/bhaji-platter.jpg', true, 2),
    (v_restaurant_id, v_addons, 'Butter', '35', 'veg', '/images/apnaa/masala-pav.jpg', true, 3),
    (v_restaurant_id, v_addons, 'Extra Butter Pav (1 pcs)', '20', 'veg', '/images/apnaa/masala-pav.jpg', true, 4),
    (v_restaurant_id, v_addons, 'Onion Fry', '70', 'veg', '/images/apnaa/bhaji-platter.jpg', true, 5),
    (v_restaurant_id, v_addons, 'Capsicum Fry', '70', 'veg', '/images/apnaa/bhaji-platter.jpg', true, 6),
    (v_restaurant_id, v_addons, 'Garlic Chutney Fry', '80', 'veg', '/images/apnaa/bhaji-platter.jpg', true, 7),
    (v_restaurant_id, v_addons, 'Roasted Papad', '20', 'veg', '/images/apnaa/bhaji-platter.jpg', true, 8),
    (v_restaurant_id, v_addons, 'Masala Papad', '50', 'veg', '/images/apnaa/bhaji-platter.jpg', true, 9);

  -- Fasting Items
  INSERT INTO public.menu_items (restaurant_id, category_id, name, price_label, dietary_tag, image_url, is_active, display_order) VALUES
    (v_restaurant_id, v_fasting, 'French Fries', '100', 'veg', '/images/apnaa/french-fries.jpg', true, 1);

  -- Sandwich
  INSERT INTO public.menu_items (restaurant_id, category_id, name, price_label, dietary_tag, is_popular, image_url, is_active, display_order) VALUES
    (v_restaurant_id, v_sandwich, 'Veg Sandwich', '70', 'veg', false, '/images/apnaa/veg-sandwich.svg', true, 1),
    (v_restaurant_id, v_sandwich, 'Veg. Toast Sandwich', '80', 'veg', false, '/images/apnaa/veg-sandwich.svg', true, 2),
    (v_restaurant_id, v_sandwich, 'Veg Cheese Sandwich', '110', 'veg', false, '/images/apnaa/veg-sandwich.svg', true, 3),
    (v_restaurant_id, v_sandwich, 'Veg Cheese Toast', '120', 'veg', false, '/images/apnaa/veg-sandwich.svg', true, 4),
    (v_restaurant_id, v_sandwich, 'Only Cheese Sandwich', '120', 'veg', false, '/images/apnaa/veg-sandwich.svg', true, 5),
    (v_restaurant_id, v_sandwich, 'Only Cheese Toast Sandwich', '130', 'veg', false, '/images/apnaa/veg-sandwich.svg', true, 6),
    (v_restaurant_id, v_sandwich, 'Veg Grill Sandwich', '120', 'veg', false, '/images/apnaa/veg-sandwich.svg', true, 7),
    (v_restaurant_id, v_sandwich, 'Veg Cheese Grill Sandwich', '180', 'veg', true, '/images/apnaa/veg-sandwich.svg', true, 8),
    (v_restaurant_id, v_sandwich, 'Cheese Grill Sandwich', '160', 'veg', false, '/images/apnaa/veg-sandwich.svg', true, 9),
    (v_restaurant_id, v_sandwich, 'Veg Paneer Grill', '160', 'veg', false, '/images/apnaa/veg-sandwich.svg', true, 10),
    (v_restaurant_id, v_sandwich, 'Cheese Chilly Toast', '150', 'veg', false, '/images/apnaa/veg-sandwich.svg', true, 11),
    (v_restaurant_id, v_sandwich, 'Bread Butter', '50', 'veg', false, '/images/apnaa/veg-sandwich.svg', true, 12),
    (v_restaurant_id, v_sandwich, 'Bread Butter Toast', '60', 'veg', false, '/images/apnaa/veg-sandwich.svg', true, 13),
    (v_restaurant_id, v_sandwich, 'Bread Butter Jam', '60', 'veg', false, '/images/apnaa/veg-sandwich.svg', true, 14),
    (v_restaurant_id, v_sandwich, 'Bread Butter Jam Toast', '70', 'veg', false, '/images/apnaa/veg-sandwich.svg', true, 15),
    (v_restaurant_id, v_sandwich, 'Bread Butter Jam Cheese', '140', 'veg', false, '/images/apnaa/veg-sandwich.svg', true, 16),
    (v_restaurant_id, v_sandwich, 'Bread Butter Jam Cheese Toast', '150', 'veg', false, '/images/apnaa/veg-sandwich.svg', true, 17),
    (v_restaurant_id, v_sandwich, 'Chutney Sandwich', '60', 'veg', false, '/images/apnaa/veg-sandwich.svg', true, 18),
    (v_restaurant_id, v_sandwich, 'Chutney Toast', '70', 'veg', false, '/images/apnaa/veg-sandwich.svg', true, 19);

  -- Lunch Munch
  INSERT INTO public.menu_items (restaurant_id, category_id, name, price_label, dietary_tag, description, image_url, is_active, display_order) VALUES
    (v_restaurant_id, v_lunch, 'Veg Pulav', '120', 'veg', 'Available 12:00 PM to 4:00 PM', '/images/apnaa/veg-thali.svg', true, 1),
    (v_restaurant_id, v_lunch, 'Veg. Thali', '130', 'veg', '2 Chapati, Pulav, 2 Bhaji & 1 Papad (12:00 PM to 4:00 PM)', '/images/apnaa/veg-thali.svg', true, 2),
    (v_restaurant_id, v_lunch, 'Dal Khichdi', '170', 'veg', null, '/images/apnaa/veg-thali.svg', true, 3),
    (v_restaurant_id, v_lunch, 'Dal Khichdi Tadka', '185', 'veg', null, '/images/apnaa/veg-thali.svg', true, 4),
    (v_restaurant_id, v_lunch, 'Extra Chapati', '10', 'veg', null, '/images/apnaa/veg-thali.svg', true, 5),
    (v_restaurant_id, v_lunch, 'Extra Butter Chapati', '20', 'veg', null, '/images/apnaa/veg-thali.svg', true, 6);

  -- Oven Fresh
  INSERT INTO public.menu_items (restaurant_id, category_id, name, price_label, dietary_tag, image_url, is_active, display_order) VALUES
    (v_restaurant_id, v_pizza, 'Veg Pizza', '200', 'veg', '/images/apnaa/margherita-pizza.svg', true, 1),
    (v_restaurant_id, v_pizza, 'Only Cheese Pizza', '210', 'veg', '/images/apnaa/margherita-pizza.svg', true, 2),
    (v_restaurant_id, v_pizza, 'Veg Jain Pizza', '200', 'jain', '/images/apnaa/margherita-pizza.svg', true, 3),
    (v_restaurant_id, v_pizza, 'Mushroom Pizza', '220', 'veg', '/images/apnaa/margherita-pizza.svg', true, 4),
    (v_restaurant_id, v_pizza, 'Baby Corn Pizza', '220', 'veg', '/images/apnaa/margherita-pizza.svg', true, 5),
    (v_restaurant_id, v_pizza, 'Veg Paneer Pizza', '200', 'veg', '/images/apnaa/margherita-pizza.svg', true, 6),
    (v_restaurant_id, v_pizza, 'Only Paneer Pizza', '210', 'veg', '/images/apnaa/margherita-pizza.svg', true, 7),
    (v_restaurant_id, v_pizza, 'Paneer Sch. Pizza', '220', 'veg', '/images/apnaa/margherita-pizza.svg', true, 8),
    (v_restaurant_id, v_pizza, 'Schezwan Mix Pizza', '220', 'veg', '/images/apnaa/margherita-pizza.svg', true, 9),
    (v_restaurant_id, v_pizza, 'Garlic Bread', '130', 'veg', '/images/apnaa/margherita-pizza.svg', true, 10),
    (v_restaurant_id, v_pizza, 'Cheese Garlic Bread', '180', 'veg', '/images/apnaa/margherita-pizza.svg', true, 11);

  -- Chinese Soup (12 PM - 4 PM & 7 PM - 12 AM)
  INSERT INTO public.menu_items (restaurant_id, category_id, name, price_label, dietary_tag, is_popular, image_url, is_active, display_order) VALUES
    (v_restaurant_id, v_soup, 'Tomato Soup', '130', 'veg', false, '/images/apnaa/veg-soup.svg', true, 1),
    (v_restaurant_id, v_soup, 'Veg. Clear Soup', '130', 'veg', false, '/images/apnaa/veg-soup.svg', true, 2),
    (v_restaurant_id, v_soup, 'Veg Noodle Soup', '130', 'veg', false, '/images/apnaa/veg-soup.svg', true, 3),
    (v_restaurant_id, v_soup, 'Veg Sweet Corn Soup', '130', 'veg', false, '/images/apnaa/veg-soup.svg', true, 4),
    (v_restaurant_id, v_soup, 'Veg Hot & Sour Soup', '130', 'veg', false, '/images/apnaa/veg-soup.svg', true, 5),
    (v_restaurant_id, v_soup, 'Veg Manchow Soup', '130', 'veg', true, '/images/apnaa/veg-soup.svg', true, 6),
    (v_restaurant_id, v_soup, 'Sweetcorn Mushroom Soup', '140', 'veg', false, '/images/apnaa/veg-soup.svg', true, 7),
    (v_restaurant_id, v_soup, 'Mushroom Soup', '140', 'veg', false, '/images/apnaa/veg-soup.svg', true, 8),
    (v_restaurant_id, v_soup, 'Extra Fried Noodle', '40', 'veg', false, '/images/apnaa/veg-soup.svg', true, 9);

  -- Starters (12 PM - 4 PM & 7 PM - 12 AM)
  INSERT INTO public.menu_items (restaurant_id, category_id, name, price_label, dietary_tag, is_popular, image_url, is_active, display_order) VALUES
    (v_restaurant_id, v_starters, 'Paneer Schezwan', '250', 'veg', false, '/images/apnaa/paneer-chilly.jpg', true, 1),
    (v_restaurant_id, v_starters, 'Paneer Steak', '250', 'veg', false, '/images/apnaa/paneer-chilly.jpg', true, 2),
    (v_restaurant_id, v_starters, 'Paneer Pakoda', '200', 'veg', false, '/images/apnaa/paneer-chilly.jpg', true, 3),
    (v_restaurant_id, v_starters, 'Spring Roll', '200', 'veg', false, '/images/apnaa/paneer-chilly.jpg', true, 4),
    (v_restaurant_id, v_starters, 'Schezwan Spring Roll', '220', 'veg', false, '/images/apnaa/paneer-chilly.jpg', true, 5),
    (v_restaurant_id, v_starters, 'Paneer Schezwan Spring Roll', '250', 'veg', false, '/images/apnaa/paneer-chilly.jpg', true, 6),
    (v_restaurant_id, v_starters, 'Idli Chilly (Dry/Gravy)', '200', 'veg', false, '/images/apnaa/steam-idli.jpg', true, 7),
    (v_restaurant_id, v_starters, 'Chinese Bhel', '190', 'veg', false, '/images/apnaa/paneer-chilly.jpg', true, 8),
    (v_restaurant_id, v_starters, 'Veg Crispy', '200', 'veg', true, '/images/apnaa/paneer-chilly.jpg', true, 9),
    (v_restaurant_id, v_starters, 'Mushroom Crispy', '250', 'veg', false, '/images/apnaa/paneer-chilly.jpg', true, 10),
    (v_restaurant_id, v_starters, 'Aloo Crispy', '200', 'veg', false, '/images/apnaa/paneer-chilly.jpg', true, 11),
    (v_restaurant_id, v_starters, 'Aloo Chilly', '250', 'veg', false, '/images/apnaa/paneer-chilly.jpg', true, 12),
    (v_restaurant_id, v_starters, 'Paneer Chilly (Dry/Gravy)', '250', 'veg', true, '/images/apnaa/paneer-chilly.jpg', true, 13),
    (v_restaurant_id, v_starters, 'Mushroom Chilly', '250', 'veg', false, '/images/apnaa/paneer-chilly.jpg', true, 14),
    (v_restaurant_id, v_starters, 'Babycorn Crispy', '270', 'veg', false, '/images/apnaa/paneer-chilly.jpg', true, 15),
    (v_restaurant_id, v_starters, 'Paneer Crispy', '250', 'veg', false, '/images/apnaa/paneer-chilly.jpg', true, 16);

  -- Main Course
  INSERT INTO public.menu_items (restaurant_id, category_id, name, price_label, dietary_tag, is_popular, image_url, is_active, display_order) VALUES
    (v_restaurant_id, v_main, 'American Choupsey', '230', 'veg', false, '/images/apnaa/paneer-chilly.jpg', true, 1),
    (v_restaurant_id, v_main, 'Schezwan Choupsey', '250', 'veg', false, '/images/apnaa/paneer-chilly.jpg', true, 2),
    (v_restaurant_id, v_main, 'Veg Manchurian (Dry/Gravy)', '200', 'veg', true, '/images/apnaa/paneer-chilly.jpg', true, 3),
    (v_restaurant_id, v_main, 'Paneer Manchurian (Dry/Gravy)', '250', 'veg', false, '/images/apnaa/paneer-chilly.jpg', true, 4),
    (v_restaurant_id, v_main, 'Mushroom Manchurian (Dry/Gravy)', '250', 'veg', false, '/images/apnaa/paneer-chilly.jpg', true, 5),
    (v_restaurant_id, v_main, 'Hong Kong Gravy', '220', 'veg', false, '/images/apnaa/paneer-chilly.jpg', true, 6),
    (v_restaurant_id, v_main, 'Hot Ball Garlic (Dry/Gravy)', '220', 'veg', false, '/images/apnaa/paneer-chilly.jpg', true, 7),
    (v_restaurant_id, v_main, 'Baby Corn Manchurian (Dry/Gravy)', '250', 'veg', false, '/images/apnaa/paneer-chilly.jpg', true, 8);

  -- Rice
  INSERT INTO public.menu_items (restaurant_id, category_id, name, price_label, dietary_tag, is_popular, image_url, is_active, display_order) VALUES
    (v_restaurant_id, v_rice, 'Fried Rice', '180', 'veg', false, '/images/apnaa/veg-noodles-rice.svg', true, 1),
    (v_restaurant_id, v_rice, 'Schezwan Fried Rice', '200', 'veg', true, '/images/apnaa/veg-noodles-rice.svg', true, 2),
    (v_restaurant_id, v_rice, 'Spl. Fried Rice', '250', 'veg', false, '/images/apnaa/veg-noodles-rice.svg', true, 3),
    (v_restaurant_id, v_rice, 'Chettinad Fried Rice', '200', 'veg', false, '/images/apnaa/veg-noodles-rice.svg', true, 4),
    (v_restaurant_id, v_rice, 'Hong Kong Fried Rice', '200', 'veg', false, '/images/apnaa/veg-noodles-rice.svg', true, 5),
    (v_restaurant_id, v_rice, 'Singapore Fried Rice', '200', 'veg', false, '/images/apnaa/veg-noodles-rice.svg', true, 6),
    (v_restaurant_id, v_rice, 'Peking Rice', '200', 'veg', false, '/images/apnaa/veg-noodles-rice.svg', true, 7),
    (v_restaurant_id, v_rice, 'Rice & Noodles Mix', '200', 'veg', false, '/images/apnaa/veg-noodles-rice.svg', true, 8),
    (v_restaurant_id, v_rice, 'Garlic Fried Rice', '230', 'veg', false, '/images/apnaa/veg-noodles-rice.svg', true, 9),
    (v_restaurant_id, v_rice, 'Burnt Garlic Fried Rice', '200', 'veg', false, '/images/apnaa/veg-noodles-rice.svg', true, 10),
    (v_restaurant_id, v_rice, 'Triple Schezwan Rice', '280', 'veg', true, '/images/apnaa/veg-noodles-rice.svg', true, 11),
    (v_restaurant_id, v_rice, 'Combination Schezwan Rice', '230', 'veg', false, '/images/apnaa/veg-noodles-rice.svg', true, 12),
    (v_restaurant_id, v_rice, 'Manchurian Fried Rice', '250', 'veg', false, '/images/apnaa/veg-noodles-rice.svg', true, 13),
    (v_restaurant_id, v_rice, 'Extra Schezwan Sauce', '30', 'veg', false, '/images/apnaa/veg-noodles-rice.svg', true, 14);

  -- Veg Chinese Noodles
  INSERT INTO public.menu_items (restaurant_id, category_id, name, price_label, dietary_tag, is_popular, image_url, is_active, display_order) VALUES
    (v_restaurant_id, v_noodles, 'Hakka Noodles', '180', 'veg', true, '/images/apnaa/veg-noodles-rice.svg', true, 1),
    (v_restaurant_id, v_noodles, 'Schezwan Hakka Noodles', '200', 'veg', false, '/images/apnaa/veg-noodles-rice.svg', true, 2),
    (v_restaurant_id, v_noodles, 'Singapore Noodles', '200', 'veg', false, '/images/apnaa/veg-noodles-rice.svg', true, 3),
    (v_restaurant_id, v_noodles, 'Hong Kong Noodles', '200', 'veg', false, '/images/apnaa/veg-noodles-rice.svg', true, 4),
    (v_restaurant_id, v_noodles, 'Manchurian Noodles', '250', 'veg', false, '/images/apnaa/veg-noodles-rice.svg', true, 5);

  -- Juice
  INSERT INTO public.menu_items (restaurant_id, category_id, name, price_label, dietary_tag, image_url, is_active, display_order) VALUES
    (v_restaurant_id, v_juice, 'Anar', '200', 'veg', '/images/apnaa/fresh-juice.jpg', true, 1),
    (v_restaurant_id, v_juice, 'Mara Mari', '150', 'veg', '/images/apnaa/fresh-juice.jpg', true, 2),
    (v_restaurant_id, v_juice, 'Apple', '150', 'veg', '/images/apnaa/fresh-juice.jpg', true, 3),
    (v_restaurant_id, v_juice, 'Pineapple', '130', 'veg', '/images/apnaa/fresh-juice.jpg', true, 4),
    (v_restaurant_id, v_juice, 'Orange', '110', 'veg', '/images/apnaa/fresh-juice.jpg', true, 5),
    (v_restaurant_id, v_juice, 'Mosambi', '100', 'veg', '/images/apnaa/fresh-juice.jpg', true, 6),
    (v_restaurant_id, v_juice, 'Water Melon', '100', 'veg', '/images/apnaa/fresh-juice.jpg', true, 7),
    (v_restaurant_id, v_juice, 'Cocktail Juice', '130', 'veg', '/images/apnaa/fresh-juice.jpg', true, 8),
    (v_restaurant_id, v_juice, 'Grapes', '120', 'veg', '/images/apnaa/fresh-juice.jpg', true, 9),
    (v_restaurant_id, v_juice, 'Ganga Jamuna', '120', 'veg', '/images/apnaa/fresh-juice.jpg', true, 10);

  -- Milk Shake
  INSERT INTO public.menu_items (restaurant_id, category_id, name, price_label, dietary_tag, description, image_url, is_active, display_order) VALUES
    (v_restaurant_id, v_milkshake, 'Mango (Seasonal)', '250', 'veg', 'Extra Ice-Cream charged extra', '/images/apnaa/milkshake-lassi.jpg', true, 1),
    (v_restaurant_id, v_milkshake, 'Strawberry (Seasonal)', '250', 'veg', null, '/images/apnaa/milkshake-lassi.jpg', true, 2),
    (v_restaurant_id, v_milkshake, 'Sitafal (Seasonal)', '150', 'veg', null, '/images/apnaa/milkshake-lassi.jpg', true, 3),
    (v_restaurant_id, v_milkshake, 'Chikoo', '180', 'veg', null, '/images/apnaa/milkshake-lassi.jpg', true, 4),
    (v_restaurant_id, v_milkshake, 'Apple', '150', 'veg', null, '/images/apnaa/milkshake-lassi.jpg', true, 5),
    (v_restaurant_id, v_milkshake, 'Banana', '150', 'veg', null, '/images/apnaa/milkshake-lassi.jpg', true, 6),
    (v_restaurant_id, v_milkshake, 'Vanilla', '150', 'veg', null, '/images/apnaa/milkshake-lassi.jpg', true, 7),
    (v_restaurant_id, v_milkshake, 'Rose Syrup', '150', 'veg', null, '/images/apnaa/milkshake-lassi.jpg', true, 8),
    (v_restaurant_id, v_milkshake, 'Kesar (Normal)', '160', 'veg', null, '/images/apnaa/milkshake-lassi.jpg', true, 9),
    (v_restaurant_id, v_milkshake, 'Chocolate', '170', 'veg', null, '/images/apnaa/milkshake-lassi.jpg', true, 10),
    (v_restaurant_id, v_milkshake, 'Cold Coffee', '170', 'veg', null, '/images/apnaa/milkshake-lassi.jpg', true, 11),
    (v_restaurant_id, v_milkshake, 'Chikoo Chocolate', '200', 'veg', null, '/images/apnaa/milkshake-lassi.jpg', true, 12);

  -- Falooda & Fruit Desserts
  INSERT INTO public.menu_items (restaurant_id, category_id, name, price_label, dietary_tag, image_url, is_active, display_order) VALUES
    (v_restaurant_id, v_falooda, 'Royal Falooda', '180', 'veg', '/images/apnaa/falooda.jpg', true, 1),
    (v_restaurant_id, v_falooda, 'Kesar Falooda', '200', 'veg', '/images/apnaa/falooda.jpg', true, 2),
    (v_restaurant_id, v_falooda, 'Special Falooda', '250', 'veg', '/images/apnaa/falooda.jpg', true, 3),
    (v_restaurant_id, v_falooda, 'Plain Jelly', '130', 'veg', '/images/apnaa/falooda.jpg', true, 4),
    (v_restaurant_id, v_falooda, 'Jelly With Ice-Cream', '160', 'veg', '/images/apnaa/falooda.jpg', true, 5),
    (v_restaurant_id, v_falooda, 'Fruit Salad', '150', 'veg', '/images/apnaa/falooda.jpg', true, 6),
    (v_restaurant_id, v_falooda, 'Fruit Salad With Ice-Cream', '180', 'veg', '/images/apnaa/falooda.jpg', true, 7),
    (v_restaurant_id, v_falooda, 'Fruit+Jelly with Cream', '200', 'veg', '/images/apnaa/falooda.jpg', true, 8);

  -- Hot & Other Beverages
  INSERT INTO public.menu_items (restaurant_id, category_id, name, price_label, dietary_tag, is_popular, image_url, is_active, display_order) VALUES
    (v_restaurant_id, v_beverages, 'Tea', '20', 'veg', false, '/images/apnaa/hot-coffee.jpg', true, 1),
    (v_restaurant_id, v_beverages, 'Filter Coffee', '40', 'veg', true, '/images/apnaa/hot-coffee.jpg', true, 2),
    (v_restaurant_id, v_beverages, 'Nescafe Coffee', '40', 'veg', false, '/images/apnaa/hot-coffee.jpg', true, 3),
    (v_restaurant_id, v_beverages, 'Butter Milk', '30', 'veg', false, '/images/apnaa/milkshake-lassi.jpg', true, 4),
    (v_restaurant_id, v_beverages, 'Lassi', '70', 'veg', false, '/images/apnaa/milkshake-lassi.jpg', true, 5),
    (v_restaurant_id, v_beverages, 'Special Lassi', '100', 'veg', false, '/images/apnaa/milkshake-lassi.jpg', true, 6),
    (v_restaurant_id, v_beverages, 'Fresh Lime Juice', '60', 'veg', false, '/images/apnaa/fresh-juice.jpg', true, 7),
    (v_restaurant_id, v_beverages, 'Fresh Lime Soda', '100', 'veg', false, '/images/apnaa/fresh-juice.jpg', true, 8),
    (v_restaurant_id, v_beverages, 'Soft Drinks', 'MRP', 'veg', false, '/images/apnaa/fresh-juice.jpg', true, 9),
    (v_restaurant_id, v_beverages, 'Mineral Water', 'MRP', 'veg', false, '/images/apnaa/fresh-juice.jpg', true, 10),
    (v_restaurant_id, v_beverages, 'Red Bull', 'MRP', 'veg', false, '/images/apnaa/fresh-juice.jpg', true, 11);

  -- Ice Cream
  INSERT INTO public.menu_items (restaurant_id, category_id, name, price_label, dietary_tag, image_url, is_active, display_order) VALUES
    (v_restaurant_id, v_icecream, 'Ukadiche Modak Ice Cream', '99', 'veg', '/images/apnaa/ice-cream.jpg', true, 1),
    (v_restaurant_id, v_icecream, 'Puranpoli Ice Cream', '99', 'veg', '/images/apnaa/ice-cream.jpg', true, 2),
    (v_restaurant_id, v_icecream, 'Mysore Paak Ice Cream', '99', 'veg', '/images/apnaa/ice-cream.jpg', true, 3),
    (v_restaurant_id, v_icecream, 'Cutting Chai Biskoot Ice Cream', '99', 'veg', '/images/apnaa/ice-cream.jpg', true, 4),
    (v_restaurant_id, v_icecream, 'Sheer Ghurma Ice Cream', '99', 'veg', '/images/apnaa/ice-cream.jpg', true, 5),
    (v_restaurant_id, v_icecream, 'Salted Caramel Popcorn Ice Cream', '99', 'veg', '/images/apnaa/ice-cream.jpg', true, 6),
    (v_restaurant_id, v_icecream, 'Yorkshire Butter Scotch Ice Cream', '99', 'veg', '/images/apnaa/ice-cream.jpg', true, 7),
    (v_restaurant_id, v_icecream, 'Dark Chocolate with Dark Cookies Ice Cream', '99', 'veg', '/images/apnaa/ice-cream.jpg', true, 8),
    (v_restaurant_id, v_icecream, 'Naarial Bhaat Ice Cream', '99', 'veg', '/images/apnaa/ice-cream.jpg', true, 9),
    (v_restaurant_id, v_icecream, 'Amrood Ice Cream', '99', 'veg', '/images/apnaa/ice-cream.jpg', true, 10),
    (v_restaurant_id, v_icecream, 'Dakkhan Sitaphal Ice Cream', '99', 'veg', '/images/apnaa/ice-cream.jpg', true, 11),
    (v_restaurant_id, v_icecream, 'Ratnagiri Mango Ice Cream', '99', 'veg', '/images/apnaa/ice-cream.jpg', true, 12),
    (v_restaurant_id, v_icecream, 'Jackfruit Ice Cream', '99', 'veg', '/images/apnaa/ice-cream.jpg', true, 13),
    (v_restaurant_id, v_icecream, 'South Indian Filter Coffee Ice Cream', '99', 'veg', '/images/apnaa/ice-cream.jpg', true, 14);
END $$;
