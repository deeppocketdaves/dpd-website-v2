/**
 * Every fact about the business lives here. Change it once and the whole
 * site (pages, open/closed sign, search-engine data) follows.
 */
export const business = {
  name: "Deep Pocket Dave's",
  owner: 'Dave Neill',
  description:
    "Paducah's only pool hall. Nine tables, leagues, tournaments, hand made pizza and cold beer on Clarks River Road.",
  phone: '270-817-9055',
  tel: '+12708179055',
  street: '4420 Clarks River Rd',
  city: 'Paducah',
  region: 'KY',
  zip: '42003',
  lat: 37.04418475264144,
  lng: -88.54780601779096,
  site: 'https://deeppocketdaves.com',
  facebook: 'https://www.facebook.com/people/Deep-Pocket-Daves/61591653597759/',

  /**
   * 0 = Sunday. Times are 24-hour; a close past midnight keeps counting,
   * so "26:00" is 2am the next morning. `null` means closed.
   */
  hours: [
    null,
    ['15:00', '24:00'],
    ['15:00', '24:00'],
    ['15:00', '24:00'],
    ['15:00', '24:00'],
    ['15:00', '26:00'],
    ['12:00', '26:00'],
  ],

  tables: { sevenFoot: 8, nineFoot: 1 },
  prices: { sevenFootGame: '75¢', sevenFootHour: '$6', nineFootHour: '$8' },
};

export const directions = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
  `${business.name}, ${business.street}, ${business.city}, ${business.region} ${business.zip}`,
)}`;
