const HOME = 'Village Mundi (Nangal), District Rewari, Haryana';

export default {
  groom: 'Aditya',
  bride: 'Preeti',
  date: '2027-01-25',
  dateText: 'Monday, 25 January 2027',
  countdownTo: '2027-01-25T16:00:00+05:30',
  countdownTitle: 'Until the baraat departs',
  invitation: 'With the infinite grace of God and the blessings of our ancestors, the Swami family invites you to share our joy.',
  music: '',        // 'song.mp3'

  // One line of the mantra per entry
  mantra: [
    'मंगलम् भगवान् विष्णुः',
    'मंगलम् गरुडध्वजः ।',
    'मंगलम् पुण्डरीकाक्षः',
    'मंगलायतनो हरिः ॥'
  ],

  days: [
    { day: 'Saturday', date: '23', events: [
      ['11:00 AM', 'Prati Bhoj'],
      ['2:00 PM', 'Bhaat'],
      ['4:00 PM', 'Lagan']
    ] },
    { day: 'Sunday', date: '24', events: [
      ['2:00 PM', 'Chaak']
    ] },
    { day: 'Monday', date: '25', events: [
      ['12:00 noon', 'Ghudchadhi'],
      ['4:00 PM', 'Departure of Baraat']
    ] }
  ],

  families: [
    { name: 'Aditya', lines: ['Grandson of Late Smt. Murti Devi and Shri Amar Singh Swami', 'Son of Smt. Sapna and Shri Shiv Kumar Swami', HOME] },
    { name: 'Preeti', lines: ['Daughter of Smt. Babita and Shri Manoj Swami', 'Najafgarh, New Delhi-43'] }
  ],

  from: { name: 'Our home', address: HOME, note: 'Monday, 25 January, 4:00 PM', map: '' },
  to: { name: 'Afariyas Farm', address: 'IGL CNG Station, Village Paprawat, Najafgarh, New Delhi-43', note: 'The wedding venue', map: '' },

  vows: [
    'To nourish and care for one another',
    'To grow in strength together',
    'To prosper with honesty',
    'To fill the home with happiness',
    'To cherish family',
    'To stay side by side through every season',
    'To remain friends for life'
  ],

  waiting: 'Awaiting you: Shri Nihal, Shri Mahavir (SI HP), Ravidutt (Teacher), Vikas, Mahesh, Ayush, Anish and the entire Swami family',
  host: 'Shri Amar Singh Swami',
  hostLines: [
    'and all relatives and friends',
    'Swami Sweets and Restaurant (SSR)',
    'Radiant Infratel Pvt. Ltd.'
  ],
  closing: 'Your presence and blessings will complete our joy.',

  supabaseUrl: '',  // 'https://xxxx.supabase.co'
  supabaseKey: ''   // publishable key only, never the secret key
};
