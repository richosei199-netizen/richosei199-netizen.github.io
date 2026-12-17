/*
 * UniMind Robotics website - SETTINGS
 * ===================================
 * This is the only file you need to edit to run the shop. Change the values between the quotes,
 * save, and refresh the page. Anything left empty ('' or null) is simply hidden on the website.
 */
window.UNIMIND = {
  company: 'UniMind Robotics',
  tagline: 'We are the dreamers',

  // ── How customers reach you ────────────────────────────────────────────────
  // WhatsApp number in international format, digits only (e.g. 233241234567). Orders are sent here.
  whatsapp: '233530235739',
  email: 'richosei199@gmail.com', // order emails and the contact form go here
  phone: '+233 53 023 5739', // shown on the contact section
  address: 'Ghana', // e.g. 'Accra, Ghana'
  social: {
    facebook: '',
    instagram: '',
    youtube: '',
    tiktok: '',
  },

  // ── Shop ──────────────────────────────────────────────────────────────────
  // Currency code (ISO 4217): 'GHS' Ghana cedi, 'NGN' naira, 'KES' Kenyan shilling, 'USD', ...
  currency: 'GHS',
  // Online payment with Paystack (cards and mobile money). Paste your PUBLIC key (starts with pk_live_
  // or pk_test_) from dashboard.paystack.com > Settings > API Keys. Leave empty to take orders by
  // WhatsApp / email only. Online payment is only offered when every item in the cart has a price.
  paystackPublicKey: '',
  // Delivery text shown in the checkout
  deliveryNote: 'We confirm the delivery cost and time with you on WhatsApp or by phone before sending your order.',

  // Products: set "price" to a number (e.g. 1200) to show it and allow online payment.
  // null = "Price on request": customers can still order, and you send them the price.
  products: [
    {
      id: 'ubot-kit',
      name: 'Ubot Robot Kit',
      badge: 'Most popular',
      price: null,
      image: 'assets/img/box-front.webp',
      summary: 'Build your own Ubot: all 3D-printed parts, motors, servos, sensor and electronics in one box.',
      includes: [
        '3D-printed chassis, arm and gripper (15 parts)',
        '4 TT gear motors and 4 wheels',
        '4 micro servos for the arm and gripper',
        'ESP32 controller, L298N motor driver, power board',
        'HC-SR04 distance sensor, LED and buzzer',
        'USB cable and step-by-step student book',
      ],
    },
    {
      id: 'ubot-ready',
      name: 'Ubot Ready to Code',
      badge: 'No building needed',
      price: null,
      image: 'assets/img/ubot-hero.webp',
      summary: 'Assembled, tested and with the firmware installed. Unbox it, connect the USB cable and start coding.',
      includes: [
        'Fully assembled and tested Ubot',
        'Firmware installed (USB and phone mode)',
        'USB cable',
        'Student book with 19 block lessons and 12 Python lessons',
      ],
    },
    {
      id: 'ubot-classroom',
      name: 'Classroom Pack',
      badge: 'For schools',
      price: null,
      image: 'assets/img/action-celebrate.webp',
      summary: 'Five Ubot kits for a class or a robotics club, with teacher support to get you started.',
      includes: [
        '5 Ubot Robot Kits',
        'Teacher onboarding session',
        'Lesson plans from the student book',
        'Priority support from UniMind Robotics',
      ],
    },
    {
      id: 'ubot-parts',
      name: '3D-Printed Parts Set',
      badge: 'For makers',
      price: null,
      image: 'assets/img/ubot-high.webp',
      summary: 'Just the printed parts, if you already have the motors, servos and electronics.',
      includes: [
        'All 15 printed parts in Ubot colours',
        'Gripper pins and clips',
        'Assembly guide (student book, Part 1)',
      ],
    },
  ],

  // ── Accounts (sign up / log in) ─────────────────────────────────────────────
  // Free Firebase project: console.firebase.google.com > your project > Project settings >
  // "Your apps" > Web app > copy the values from firebaseConfig here. See website/FIREBASE-SETUP.md.
  // While apiKey is empty, the Log in page says accounts are coming soon.
  firebase: {
    apiKey: 'AIzaSyCcLaQ4otXUN6FzdLqlCZ3wE428JL-YSuM',
    authDomain: 'unimind-app.firebaseapp.com',
    projectId: 'unimind-app',
    appId: '1:334309657057:web:9123bed6745ccd8077aaa0',
    storageBucket: 'unimind-app.firebasestorage.app',
    messagingSenderId: '334309657057',
  },
  firebaseSdk: '13.5.1',

  // ── Downloads ─────────────────────────────────────────────────────────────
  // Files can stay in the website's "downloads" folder, or you can paste a link to where they are
  // hosted (for example a GitHub Release), which is better for the large Windows installer.
  downloads: {
    windows: { file: 'https://github.com/richosei199-netizen/richosei199-netizen.github.io/releases/download/v1.0.0/UbotBlocks-Setup-1.0.0.exe', version: '1.0.0', size: '127 MB' },
    android: { file: 'https://github.com/richosei199-netizen/richosei199-netizen.github.io/releases/download/v1.0.0/UbotMobile-1.0.0.apk', version: '1.0.0', size: '46 MB' },
    book: { file: 'downloads/Ubot-Blocks-Student-Book.pdf', pages: 84, size: '11 MB' },
  },
  // Paste the Google Play link here once Ubot Mobile is published, e.g.
  // 'https://play.google.com/store/apps/details?id=com.unimindrobotics.ubot'
  playStoreUrl: '',
};
