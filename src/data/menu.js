/**
 * The menu. Prices are card prices; cash gets 3.75% off.
 * `ball` picks the pool ball shown beside each section.
 */
export const menu = [
  {
    ball: 12,
    title: '12" pizzas',
    id: 'pizza',
    note: 'Made by hand.',
    items: [
      { name: 'Bank Shot', desc: 'Sausage', price: '9.99' },
      { name: 'Kick Shot', desc: 'Pepperoni', price: '9.99' },
      { name: 'Combo Shot', desc: 'Sausage and pepperoni', price: '9.99' },
      { name: 'Safety Shot', desc: 'Supreme', price: '10.99' },
    ],
  },
  {
    ball: 8,
    title: 'Appetizers',
    items: [
      { name: 'Cue Chips', desc: 'Nachos with cheese sauce', price: '5.00' },
      { name: 'Pocket of Tots', desc: 'Crispy tater tots', price: '5.00' },
      { name: 'Pocket of Fries', desc: 'Golden French fries', price: '5.00' },
      { name: 'Cue Sticks', desc: '6 mozzarella sticks', price: '6.99' },
      { name: '9 on the Snap', desc: '9 mini hot dogs', price: '6.99' },
      { name: 'Deep Pocket Rollers', desc: '10 pizza rolls', price: '6.99' },
      { name: 'Pocket Pretzel Bites', desc: 'Pretzel bites with cheese sauce', price: '7.99' },
      { name: 'Rack Attack Poppers', desc: '6 jalapeño poppers with ranch', price: '8.99' },
    ],
  },
  {
    ball: 2,
    title: 'Favorites',
    items: [
      { name: '10 Ball', desc: 'Walking taco: Doritos, taco meat, shredded cheese and sour cream', price: '8.99' },
      { name: '2 Ball', desc: 'Frito bowl: Fritos, chili, shredded cheese and sour cream', price: '7.99' },
      { name: '9 Ball Nachos', desc: 'Chili, cheese sauce, jalapeños, salsa and sour cream', price: '10.99' },
      { name: 'Break & Run Fries', desc: 'Shredded cheese, bacon, green onions and ranch', price: '8.99' },
      { name: "Rack ’Em Up Tots", desc: 'Chili, shredded cheese, bacon and sour cream', price: '8.99' },
    ],
  },
  {
    ball: 9,
    title: 'Dogs',
    items: [
      { name: 'Corner Pocket Dog', desc: 'Classic hot dog', price: '4.99' },
      { name: 'Hustler Dog', desc: 'Chili, shredded cheese, onions and jalapeños', price: '6.99' },
    ],
  },
  {
    ball: 6,
    title: 'Beer',
    items: [
      {
        name: 'Bottles and cans',
        price: '4.00',
        desc: 'Bud Light, Budweiser, Busch Light, Coors Light, Corona Extra, Kona Big Wave, Michelob Ultra, Miller Lite, Yuengling',
      },
      { name: 'Bucket of beer', desc: '5 beers', price: '18.75' },
    ],
  },
  {
    ball: 5,
    title: 'Seltzers, ciders and malt drinks',
    note: 'Ask at the bar for prices.',
    items: [
      { name: 'Angry Orchard', desc: 'Crisp Apple' },
      { name: "Jack Daniel’s Country Cocktails", desc: 'Black Jack Cola, Southern Peach, Strawberry Punch, Watermelon Punch' },
      { name: 'Smirnoff Ice', desc: 'Grape' },
      { name: 'Twisted Tea', desc: 'Original' },
    ],
  },
  {
    ball: 11,
    title: 'Soft drinks',
    items: [
      {
        name: 'Soda',
        price: '2.00',
        desc: "Coca-Cola, Diet Coke, Coke Zero, Pepsi, Diet Pepsi, Dr Pepper, Diet Dr Pepper, Dr Pepper Cream Soda, Mountain Dew, Diet Mountain Dew, Sprite, Sun Drop, Diet Sun Drop, Barq’s, A&W, A&W Zero Sugar",
      },
      { name: "Milo’s tea", desc: 'Sweet or unsweetened', price: '2.00' },
      { name: 'Coffee', price: '2.00' },
      { name: 'Water', price: '1.50' },
    ],
  },
  {
    ball: 3,
    title: 'Extras',
    items: [
      { name: 'Side of sauce', price: '0.50' },
      { name: 'Extra cheese, jalapeños, bacon and so on', price: '1.00' },
    ],
  },
];
