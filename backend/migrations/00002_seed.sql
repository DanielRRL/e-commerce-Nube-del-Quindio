-- +goose Up
INSERT INTO categories (name, slug, sort_order) VALUES
('Colchones', 'colchones', 10),
('Bases cama', 'bases-cama', 20),
('Camas y cabeceros', 'camas-y-cabeceros', 30),
('Combos', 'combos', 40),
('Almohadas', 'almohadas', 50),
('Protectores', 'protectores', 60),
('Accesorios de descanso', 'accesorios-de-descanso', 70)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO delivery_zones
(department, city, base_fee_cop, oversize_fee_cop, free_shipping_from_cop, eta_text, sort_order)
VALUES
('Quindío', 'Armenia',       25000, 20000, 2000000, '24–72 horas', 10),
('Quindío', 'Calarcá',       35000, 25000, 2500000, '24–72 horas', 20),
('Quindío', 'Circasia',      35000, 25000, 2500000, '24–72 horas', 30),
('Quindío', 'Montenegro',    35000, 25000, 2500000, '24–72 horas', 40),
('Quindío', 'La Tebaida',    35000, 25000, 2500000, '24–72 horas', 50),
('Quindío', 'Quimbaya',      35000, 25000, 2500000, '24–72 horas', 60),
('Quindío', 'Filandia',      40000, 30000, 2500000, '48–72 horas', 70)
ON CONFLICT (department, city) DO NOTHING;

INSERT INTO store_settings (id, whatsapp_number, phone, city, department)
VALUES (1, '573000000000', '573000000000', 'Armenia', 'Quindío')
ON CONFLICT (id) DO NOTHING;

-- +goose Down
DELETE FROM store_settings WHERE id = 1;
DELETE FROM delivery_zones WHERE city IN (
    'Armenia', 'Calarcá', 'Circasia', 'Montenegro',
    'La Tebaida', 'Quimbaya', 'Filandia'
) AND department = 'Quindío';
DELETE FROM categories WHERE slug IN (
    'colchones', 'bases-cama', 'camas-y-cabeceros', 'combos',
    'almohadas', 'protectores', 'accesorios-de-descanso'
);
