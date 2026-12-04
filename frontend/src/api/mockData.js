// Demo data shaped like db/schema.sql. Every account's password is "password".
export default {
  users: [
    { id: 1, email: 'admin@caterquery.test', roleId: 1, name: 'Alex Admin', role: 'admin' },
    { id: 2, email: 'sam@caterquery.test', roleId: 1, name: 'Sam Rivera', role: 'staff' },
    { id: 3, email: 'jordan@caterquery.test', roleId: 2, name: 'Jordan Lee', role: 'staff' },
    { id: 4, email: 'client@caterquery.test', roleId: 1, name: 'Morgan Patel', role: 'client' },
    { id: 5, email: 'casey@caterquery.test', roleId: 2, name: 'Casey Nguyen', role: 'client' },
  ],
  tags: [
    { id: 1, name: 'Halal', kind: 'diet' },
    { id: 2, name: 'Vegetarian', kind: 'diet' },
    { id: 3, name: 'Vegan', kind: 'diet' },
    { id: 4, name: 'Kosher', kind: 'diet' },
    { id: 10, name: 'Nuts', kind: 'allergen' },
    { id: 11, name: 'Dairy', kind: 'allergen' },
    { id: 12, name: 'Gluten', kind: 'allergen' },
    { id: 13, name: 'Eggs', kind: 'allergen' },
    { id: 14, name: 'Shellfish', kind: 'allergen' },
    { id: 15, name: 'Soy', kind: 'allergen' },
    { id: 16, name: 'Sesame', kind: 'allergen' },
  ],
  ingredients: [
    'Chicken', 'Rice', 'Yogurt', 'Garam masala', 'Chickpeas', 'Tahini', 'Lemon', 'Garlic',
    'Shrimp', 'Butter', 'Flour', 'Eggs', 'Almonds', 'Tofu', 'Soy sauce', 'Mixed greens',
    'Olive oil', 'Beef', 'Potatoes', 'Sugar', 'Cream',
  ].map((name, i) => ({ id: i + 1, name })),
  dishes: [
    { id: 1, name: 'Chicken Biryani', description: 'Spiced basmati rice layered with marinated chicken.', photoUrl: '', ingredientIds: [1, 2, 3, 4], tagIds: [1, 11] },
    { id: 2, name: 'Hummus Platter', description: 'Chickpea hummus with olive oil, served with crudités.', photoUrl: '', ingredientIds: [5, 6, 7, 8, 17], tagIds: [1, 2, 3, 4, 16] },
    { id: 3, name: 'Garlic Butter Shrimp', description: 'Pan-seared shrimp in lemon garlic butter.', photoUrl: '', ingredientIds: [9, 10, 8, 7], tagIds: [14, 11] },
    { id: 4, name: 'Almond Cake', description: 'Light sponge with toasted almonds.', photoUrl: '', ingredientIds: [11, 12, 13, 10, 20], tagIds: [2, 10, 11, 12, 13] },
    { id: 5, name: 'Teriyaki Tofu Bowl', description: 'Glazed tofu over rice with greens.', photoUrl: '', ingredientIds: [14, 15, 2, 16], tagIds: [2, 3, 15, 12] },
    { id: 6, name: 'Garden Salad', description: 'Mixed greens with lemon olive oil dressing.', photoUrl: '', ingredientIds: [16, 17, 7], tagIds: [1, 2, 3, 4] },
    { id: 7, name: 'Beef Stew', description: 'Slow-braised beef with potatoes.', photoUrl: '', ingredientIds: [18, 19, 8, 11], tagIds: [1, 12] },
    { id: 8, name: 'Mashed Potatoes', description: 'Creamy whipped potatoes.', photoUrl: '', ingredientIds: [19, 10, 21], tagIds: [2, 11] },
  ],
  events: [
    { id: 1, name: 'Patel Wedding Reception', clientId: 4, date: '2026-12-12', venue: 'Riverside Hall', guestCount: 180, qrToken: '7d1c2f0a-demo-wedding', dishIds: [1, 2, 6, 4], staffIds: [2, 3] },
    { id: 2, name: 'Nguyen Corp Holiday Lunch', clientId: 5, date: '2026-12-19', venue: 'Nguyen Corp HQ, Floor 12', guestCount: 60, qrToken: '3b9e5d44-demo-holiday', dishIds: [5, 6, 7, 8], staffIds: [3] },
    { id: 3, name: 'Patel Engagement Brunch', clientId: 4, date: '2026-11-20', venue: 'Maple Garden Cafe', guestCount: 40, qrToken: 'a12f8c90-demo-brunch', dishIds: [2, 6], staffIds: [2] },
  ],
};
