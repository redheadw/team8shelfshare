-- Categories used by the listing CRUD feature.
INSERT INTO categories (name, description)
VALUES
  ('Electronics', 'Electronic devices and accessories'),
  ('Tools', 'Tools and equipment for projects and repairs'),
  ('Books', 'Books, novels, and educational materials'),
  ('Sports', 'Sports equipment and outdoor activities'),
  ('Home & Kitchen', 'Household and kitchen items'),
  ('Other', 'Items that do not fit into other categories')
ON CONFLICT (name) DO NOTHING;

-- Demo users for the borrow request feature.
-- Their password hashes are throwaway values; they cannot sign in.
INSERT INTO users (id, name, email, password_hash, neighborhood, bio) VALUES
  ('11111111-1111-4111-8111-111111111111', 'Ada Okafor', 'ada@example.com', '$2b$10$g.IymQTEQn4RW39OUlk9JeSvWTsCK7lsplwjqEiChR.TwYURj4Elm', 'Lake Valley North', 'Weekend gardener and DIY fan.'),
  ('22222222-2222-4222-8222-222222222222', 'Ben Morales', 'ben@example.com', '$2b$10$g.IymQTEQn4RW39OUlk9JeSvWTsCK7lsplwjqEiChR.TwYURj4Elm', 'Lake Valley South', 'Happy to lend my camping gear.'),
  ('33333333-3333-4333-8333-333333333333', 'Chloe Park', 'chloe@example.com', '$2b$10$g.IymQTEQn4RW39OUlk9JeSvWTsCK7lsplwjqEiChR.TwYURj4Elm', 'Lake Valley East', 'Bookworm and baker.')
ON CONFLICT DO NOTHING;

-- Demo listings for the borrow request feature.
INSERT INTO items (id, owner_id, category_id, title, description, condition) VALUES
  ('aaaaaaaa-0000-4000-8000-000000000001', '22222222-2222-4222-8222-222222222222', (SELECT id FROM categories WHERE name = 'Sports'), '4-Person Tent', 'Easy to set up, includes stakes.', 'good'),
  ('aaaaaaaa-0000-4000-8000-000000000002', '22222222-2222-4222-8222-222222222222', (SELECT id FROM categories WHERE name = 'Tools'), 'Cordless Drill', 'Two batteries and a set of bits.', 'new'),
  ('aaaaaaaa-0000-4000-8000-000000000003', '33333333-3333-4333-8333-333333333333', (SELECT id FROM categories WHERE name = 'Home & Kitchen'), 'Stand Mixer', 'Comes with dough hook and whisk.', 'fair'),
  ('aaaaaaaa-0000-4000-8000-000000000004', '33333333-3333-4333-8333-333333333333', (SELECT id FROM categories WHERE name = 'Books'), 'Nigerian Cookbook', 'Jollof, egusi, and more.', 'worn'),
  ('aaaaaaaa-0000-4000-8000-000000000005', '11111111-1111-4111-8111-111111111111', (SELECT id FROM categories WHERE name = 'Tools'), 'Folding Ladder', 'Six feet tall, folds flat.', 'good')
ON CONFLICT (id) DO NOTHING;

-- Verify the categories.
SELECT id, name, description
FROM categories
ORDER BY id;



-- ShelfShare demo data. Run after schema.sql.
-- Safe to re-run: rows that already exist are skipped.