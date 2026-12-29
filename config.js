const HOME = 'Village Mundi (Nangal), District Rewari, Haryana';

export default {
  groom: 'Aditya',
  bride: 'Preeti',
  date: '2027-01-25',
  dateText: 'Monday, 25 January 2027',
  countdownTo: '2027-01-25T16:00:00+05:30',
  countdownTitle: 'Until the baraat departs',
  invitation: 'With the infinite grace of God and the blessings of our ancestors, the Swami family invites you to share our joy.',
  nightLine: 'Dusk settles, the diyas are lit, and only you are awaited.',
  music: '',        // 'song.mp3'

  prayers: [
    ['Mangalam Bhagwan Vishnuh, Mangalam Garudadhwajah, Mangalam Pundarikakshah, Mangalayatano Harih',
     'May Lord Vishnu, Garudadhwaja, the lotus-eyed Hari, bring auspiciousness to all.'],
    ['Riddhi Siddhi sahit padharo, Gauriputra Ganesh. Sakutumb sab dev padharo, Brahma, Vishnu, Mahesh',
     'Come with Riddhi and Siddhi, O Ganesh, son of Gauri. Come with your families, all you gods, Brahma, Vishnu and Mahesh.']
  ],

  days: [
    { day: 'Saturday', date: '23', events: [
      ['11:00 AM', 'Preetibhoj', 'A festive meal with family and friends.'],
      ['2:00 PM', 'Bhaat', "The maternal uncle's family brings gifts and blessings."],
      ['4:00 PM', 'Lagan', 'The lagan is received with prayers and blessings.']
    ] },
    { day: 'Sunday', date: '24', events: [
      ['2:00 PM', 'Chaak', "The potter's wheel is worshipped with traditional songs."]
    ] },
    { day: 'Monday', date: '25', events: [
      ['12:00 noon', 'Ghudchadhi', 'The groom mounts the decorated mare.'],
      ['4:00 PM', 'Baraat departs', 'The procession sets out for Afariyas Farm.']
    ] }
  ],
  functionsPlace: HOME,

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

  childNote: "Old times are gone, it's the age of WhatsApp and Facebook! Forget them for a while and do come to my bhaiya's wedding, pleaj pleaj!",
  childName: 'Aarav Swami',
  waiting: 'Awaiting you: Shri Nihal, Shri Mahavir (SI HP), Ravidutt (Teacher), Vikas, Mahesh, Ayush, Anish and the entire Swami family',
  host: 'Shri Amar Singh Swami',
  hostNote: 'and all relatives and friends. Swami Sweet and Restaurant (Dholu)',
  closing: 'Your presence and blessings will complete our joy.',

  supabaseUrl: '',  // 'https://xxxx.supabase.co'
  supabaseKey: ''   // publishable key only, never the secret key
};
