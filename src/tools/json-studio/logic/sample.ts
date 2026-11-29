/** Realistic API-style sample exercising snake/kebab keys, nesting, arrays and nullability. */
export const SAMPLE_JSON = `{
  "id": 1024,
  "user_name": "ada_lovelace",
  "display-name": "Ada Lovelace",
  "email": "ada@example.com",
  "is_active": true,
  "rating": 4.8,
  "balance": 1250,
  "created_at": "2026-11-29T12:00:00Z",
  "tags": ["admin", "beta"],
  "address": {
    "street": "12 Analytical Way",
    "city": "London",
    "zip_code": "NW1 6XE",
    "geo": { "lat": 51.5237, "lng": -0.1585 }
  },
  "orders": [
    {
      "order_id": "A-1001",
      "total": 42.5,
      "item_count": 3,
      "shipped": true,
      "coupon": "SPRING10"
    },
    {
      "order_id": "A-1002",
      "total": 18.0,
      "item_count": 1,
      "shipped": false,
      "coupon": null,
      "notes": "Leave at the door"
    }
  ],
  "settings": {
    "theme": "dark",
    "notifications": { "email": true, "push": false }
  }
}
`;
