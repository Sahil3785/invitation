const HOME = 'Village Mundi (Nangal), District Rewari, Haryana';

export default {
  groom: 'Aditya',
  bride: 'Preeti',
  date: '2027-01-25',
  dateText: 'Monday, 25 January 2027',
  countdownTo: '2027-01-25T16:00:00+05:30',
  countdownTitle: 'Until the baraat departs',
  invitation: 'With the infinite grace of God and the blessings of our ancestors, the Swami family invites you to share our joy.',
  music: 'song.mp3',                // leave '' to play the site's own soft tune
  musicLoop: [3.287, 41.16],       // seconds: on reaching the second, jump back to the first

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

  // Invitation section, worded as on the printed card
  cardHost: 'Late Smt. Murti Devi W/o Sh. Amar Singh Swami',
  cardRequest: 'cordially request the pleasure of your company on the auspicious occasion of the',
  cardTitle: 'Wedding Ceremony',
  cardRelation: 'of their beloved Grand Son',
  cardMonth: 'January',
  cardDay: '25',
  cardWeekday: 'Monday',
  cardYear: '2027',
  families: [
    { name: 'Aditya', lines: ['(S/o Smt. Sapna & Sh. Shiv Kumar Swami)'] },
    { name: 'Preeti', lines: ['(D/o Smt. Babita & Sh. Manoj Swami)', 'R/o Najafgarh, New Delhi-110043'] }
  ],

  from: {
    name: 'Our home',
    address: HOME,
    note: 'Monday, 25 January, 4:00 PM',
    map: 'https://maps.app.goo.gl/VoiiegfLz41cgA8H7?g_st=ic'
  },
  to: {
    name: 'Afariyas Farm',
    address: 'IGL CNG Station, Village Paprawat, Najafgarh, New Delhi-110043',
    note: 'The wedding venue',
    map: 'https://maps.app.goo.gl/dE77eTEXuXUyUiK28?g_st=ic'
  },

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
