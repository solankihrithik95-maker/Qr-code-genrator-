-- ==============================================================================
-- Client Demo Seed: Treat Adda (/r/treat-adda)
-- Source: Printed menu photos (Shop No 1 near Trimurti Studio, Dahisar East)
-- Replace google_review_url with Treat Adda's official "Ask for reviews" link
-- (https://g.page/r/.../review) once onboarded.
-- ==============================================================================

DO $$
DECLARE
  v_restaurant_id uuid;
  v_cat_pizzas uuid;
  v_cat_burgers uuid;
  v_cat_fries uuid;
  v_cat_garlic_bread uuid;
  v_cat_momo uuid;
  v_cat_drinks uuid;
  v_cat_dessert uuid;
BEGIN
  INSERT INTO public.restaurants (
    name,
    slug,
    description,
    google_review_url,
    default_language
  )
  VALUES (
    'Treat Adda',
    'treat-adda',
    'Pizzas, Burgers, Momos & Shakes • Shop 1, near Trimurti Studio, Dahisar East (4 PM – 12 AM)',
    'https://www.google.com/maps?cid=9584876714006890885',
    'hinglish'
  )
  ON CONFLICT (slug) DO NOTHING;

  SELECT id INTO v_restaurant_id
  FROM public.restaurants
  WHERE slug = 'treat-adda';

  IF NOT EXISTS (
    SELECT 1 FROM public.menu_categories WHERE restaurant_id = v_restaurant_id
  ) THEN
    INSERT INTO public.menu_categories (restaurant_id, name, display_order)
    VALUES (v_restaurant_id, 'Pizzas', 1)
    RETURNING id INTO v_cat_pizzas;

    INSERT INTO public.menu_categories (restaurant_id, name, display_order)
    VALUES (v_restaurant_id, 'Burgers', 2)
    RETURNING id INTO v_cat_burgers;

    INSERT INTO public.menu_categories (restaurant_id, name, display_order)
    VALUES (v_restaurant_id, 'Fries', 3)
    RETURNING id INTO v_cat_fries;

    INSERT INTO public.menu_categories (restaurant_id, name, display_order)
    VALUES (v_restaurant_id, 'Garlic Bread', 4)
    RETURNING id INTO v_cat_garlic_bread;

    INSERT INTO public.menu_categories (restaurant_id, name, display_order)
    VALUES (v_restaurant_id, 'Momo', 5)
    RETURNING id INTO v_cat_momo;

    INSERT INTO public.menu_categories (restaurant_id, name, display_order)
    VALUES (v_restaurant_id, 'Drinks', 6)
    RETURNING id INTO v_cat_drinks;

    INSERT INTO public.menu_categories (restaurant_id, name, display_order)
    VALUES (v_restaurant_id, 'Dessert', 7)
    RETURNING id INTO v_cat_dessert;

    INSERT INTO public.menu_items (restaurant_id, category_id, name, description, is_active, display_order)
    VALUES
      -- Pizzas
      (v_restaurant_id, v_cat_pizzas, 'Margherita', '100% real mozzarella cheese, super cheesy • ₹129', true, 1),
      (v_restaurant_id, v_cat_pizzas, 'Onion & Paprika', 'Crispy golden onion with hot spicy paprika • ₹139', true, 2),
      (v_restaurant_id, v_cat_pizzas, 'Capsicum, Corn & Onion', 'Trio of capsicum, corn & onion with cheese • ₹149', true, 3),
      (v_restaurant_id, v_cat_pizzas, 'Paneer Loaded', 'Full of juicy paneer loaded with cheese • ₹169', true, 4),
      (v_restaurant_id, v_cat_pizzas, 'Peri Peri Paneer', 'Soft peri-peri coated paneer with lots of cheese • ₹179', true, 5),
      (v_restaurant_id, v_cat_pizzas, 'Farm Fresh', 'Loaded with onions, capsicum, tomatoes, sweet corn & olives • ₹179', true, 6),
      (v_restaurant_id, v_cat_pizzas, 'Veg Overloaded', 'Loaded with onions, paprika, capsicum, olives, paneer, corn, jalapenos & extra cheese • ₹239', true, 7),
      (v_restaurant_id, v_cat_pizzas, 'Peri Peri Veg', 'Spicy peri-peri coated veggies loaded with cheese • ₹199', true, 8),

      -- Burgers
      (v_restaurant_id, v_cat_burgers, 'Veg Burger', 'Crispy aloo patty with onion, tomato and sauces • ₹89', true, 1),
      (v_restaurant_id, v_cat_burgers, 'Cheese Burger', 'Crispy aloo patty, onion, tomato and sauces with cheese slice • ₹119', true, 2),
      (v_restaurant_id, v_cat_burgers, 'Double Veg Burger', 'Double the flavour with double aloo patty • ₹149', true, 3),
      (v_restaurant_id, v_cat_burgers, 'Tandoori Paneer Burger', 'Paneer patty with creamy tandoori sauce • ₹149', true, 4),

      -- Fries
      (v_restaurant_id, v_cat_fries, 'Salted Fries', '₹99', true, 1),
      (v_restaurant_id, v_cat_fries, 'Peri-Peri Fries', '₹109', true, 2),
      (v_restaurant_id, v_cat_fries, 'Tandoori Mayo Fries', 'Salted fries with tandoori mayo on top • ₹129', true, 3),
      (v_restaurant_id, v_cat_fries, 'Jalapeno Cheese Mayo Fries', 'Crispy aloo fries with jalapeno cheese mayo on top • ₹129', true, 4),
      (v_restaurant_id, v_cat_fries, 'BBQ Fries', 'Crispy fries with BBQ sauce on top • ₹129', true, 5),

      -- Garlic Bread
      (v_restaurant_id, v_cat_garlic_bread, 'Cheese Garlic Bread', '₹139', true, 1),
      (v_restaurant_id, v_cat_garlic_bread, 'Paneer Garlic Bread', '₹159', true, 2),

      -- Momo
      (v_restaurant_id, v_cat_momo, 'Veg Steamed Momo', 'Classic veg steamed momo (6 pcs) • ₹99', true, 1),
      (v_restaurant_id, v_cat_momo, 'Cheese Corn Momo', 'Juicy momo stuffed with cheese & corn (6 pcs) • ₹149', true, 2),
      (v_restaurant_id, v_cat_momo, 'Paneer Tikka Momo', 'Juicy momo stuffed with paneer tikka filling (6 pcs) • ₹149', true, 3),
      (v_restaurant_id, v_cat_momo, 'Pizza Momo', 'Juicy momo stuffed with pizza filling and cheese (6 pcs) • ₹159', true, 4),
      (v_restaurant_id, v_cat_momo, 'Veg Kurkure Momo', 'Crispy crunchy veg fried momo (6 pcs) • ₹179', true, 5),
      (v_restaurant_id, v_cat_momo, 'Cheese & Corn Kurkure Momo', 'Crispy & crunchy cheese and corn fried momo (6 pcs) • ₹179', true, 6),

      -- Drinks
      (v_restaurant_id, v_cat_drinks, 'Lemon Mojito', '₹69', true, 1),
      (v_restaurant_id, v_cat_drinks, 'Blueberry', '₹69', true, 2),
      (v_restaurant_id, v_cat_drinks, 'Peach Iced Tea', '₹99', true, 3),
      (v_restaurant_id, v_cat_drinks, 'Cold Coffee', '₹79', true, 4),
      (v_restaurant_id, v_cat_drinks, 'C.C With Ice Cream', 'Cold Coffee with ice cream • ₹99', true, 5),
      (v_restaurant_id, v_cat_drinks, 'Coke', 'MRP', true, 6),

      -- Dessert
      (v_restaurant_id, v_cat_dessert, 'Choco Lava Cup Cake', '₹79', true, 1),
      (v_restaurant_id, v_cat_dessert, 'Dark Choco Bowl', '₹149', true, 2),
      (v_restaurant_id, v_cat_dessert, 'Triple Choco Bowl', '₹169', true, 3);
  END IF;
END $$;
