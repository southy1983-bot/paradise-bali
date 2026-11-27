/* ============================================================
   PARADISE BALI: EDIT THIS FILE TO UPDATE THE WEBSITE
   Change the text between the quote marks "like this".
   Keep the commas and quote marks in place. Save, commit, done.
   ============================================================ */
const SITE = {
  hours: "6:30 AM – 9:00 PM",
  address: "Your address here, Bali, Indonesia",
  whatsapp: "https://wa.me/YOURNUMBER",   // e.g. https://wa.me/6281234567890
  email: "admin@example.com",
  instagram: "#",
  facebook: "#",

  muayThaiDropIn: "Rp 120,000",
  wellnessDayPass: "IDR 250,000",

  // Memberships: add or remove lines. Set popular:true on one plan.
  plans: [
    { name: "Bronze",   desc: "Gym and wellness access. No classes.", price: "Rp 1,100,000", per: "/ month" },
    { name: "Silver",   desc: "Gym, wellness and 1 programme of your choice.", price: "Rp 1,800,000", per: "/ month" },
    { name: "Gold",     desc: "Gym, wellness and any 2 programmes.", price: "Rp 2,400,000", per: "/ month", popular: true },
    { name: "Platinum", desc: "Everything included, all programmes.", price: "Rp 2,900,000", per: "/ month" }
  ],

  // Silver and Gold prices change with the programmes you pick.
  combos: [
    { title: "Silver: gym plus 1 programme", items: [
      ["Gym + Fitness classes", "Rp 1,800,000"],
      ["Gym + Pilates", "Rp 1,950,000"],
      ["Gym + Muay Thai", "Rp 1,800,000"] ] },
    { title: "Gold: gym plus 2 programmes", items: [
      ["Gym + Fitness + Pilates", "Rp 2,400,000"],
      ["Gym + Fitness + Muay Thai", "Rp 2,200,000"],
      ["Gym + Pilates + Muay Thai", "Rp 2,400,000"] ] }
  ],

  // Fitness class timetable: one row per time, one entry per day. Use "-" for no class.
  days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  timetable: [
    { time: "7:00 AM", classes: ["CrossFit", "CrossFit", "CrossFit", "CrossFit", "CrossFit", "-"] },
    { time: "8:00 AM", classes: ["HIIT", "Booty & Abs", "HIIT", "Booty & Abs", "HIIT", "-"] },
    { time: "9:00 AM", classes: ["CrossFit", "CrossFit", "CrossFit", "CrossFit", "CrossFit", "Spicy Saturday"] },
    { time: "5:00 PM", classes: ["HYROX", "Functional Builder", "HYROX", "Functional Builder", "HYROX", "-"] }
  ],

  // Price and schedule cards under the timetable. Add or remove lines freely.
  classInfo: [
    { title: "Fitness class prices", note: "Classes only: Level 1 studio, no open gym. Cards last 6 months.", items: [
      ["Single class", "IDR 250,000"],
      ["5 classes", "IDR 1,150,000"],
      ["10 classes", "IDR 2,200,000"],
      ["20 classes", "IDR 4,200,000"],
      ["1 week unlimited", "IDR 750,000"],
      ["1 month", "IDR 1,400,000"],
      ["3 months", "IDR 4,000,000"],
      ["6 months", "IDR 7,800,000"],
      ["12 months", "IDR 14,400,000"] ] },
    { title: "Muay Thai", note: "Beginner friendly. Trial schedule, times may change.", items: [
      ["Monday", "4:00 – 5:00 PM"],
      ["Tuesday", "4:00 – 5:00 PM"],
      ["Thursday", "10:00 – 11:00 AM"],
      ["Drop-in", "Rp 120,000"] ] },
    { title: "Pilates", note: "Mon to Fri: 8:00 AM reformer, 9:00 AM mat, 12:00 PM reformer, 4:00 PM mat, 5:00 PM reformer. Sat: 7:00 AM reformer, 8:00 AM mat.", items: [
      ["Mat class drop-in", "Rp 100,000"],
      ["Reformer class drop-in", "Rp 150,000"],
      ["5 mat classes", "Rp 450,000"],
      ["5 reformer classes", "Rp 675,000"],
      ["10 reformer classes", "Rp 1,250,000"],
      ["Private session", "Rp 350,000"],
      ["Monthly: open studio", "Rp 750,000"],
      ["Monthly: Pilates 4", "Rp 950,000"],
      ["Monthly: Pilates 8", "Rp 1,350,000"],
      ["Monthly: Pilates 12", "Rp 1,650,000"],
      ["Monthly: unlimited", "Rp 1,950,000"] ] }
  ],

  // Coaches: add a "photo" like photo: "images/brendan.jpg" once you have pictures.
  coaches: [
    { name: "Brendan", role: "Director and strength and conditioning coach." },
    { name: "Bibi",    role: "CrossFit coach and Olympic weightlifter." },
    { name: "Emilie",  role: "Coach and fitness enthusiast." },
    { name: "Ethan",   role: "Combat sports coach." },
    { name: "Gita",    role: "CrossFit coach." },
    { name: "Yustina", role: "Personal trainer and fitness coach." }
  ]
};
