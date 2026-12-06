/* ==========================================================
   ისტორიის სამყარო — მეფეების გენეალოგიური ხე (kings.html)
   ----------------------------------------------------------
   TREES — თითო ჩანართი (ახლა: ერთიანი სამეფო; შემდეგ — სამი სამეფო).
   თითო მმართველი:
     id      — უნიკალური (არ შეცვალო — მომავალში პროგრესი შეიძლება მიება)
     name, epithet — სახელი და ზედწოდება („აღმაშენებელი“, „ლაშა“…)
     years   — მეფობის წლები „საქართველოს ისტორიის ნარკვევებით“ (ტ. III, 1979), ვარიანტების გარეშე;
               ლაშა/რუსუდანი — 1223 (ავტორის გადაწყვეტილებით, გაკვეთილ g8-l40-ის მსგავსად)
     row     — თაობის რიგი ხეზე (0 — ზემოთ)
     parent  — მშობელი-მმართველის id (ხაზი ხეზე)
     queen   — დედოფალი-მეფე (თავსაბურავი, „დედა“ ნათესაობაში)
     course, lesson — გაკვეთილი, საიდანაც ფაქტია (check.js ამოწმებს)
     fact    — ერთი-ორი წინადადება მხოლოდ გაკვეთილის ტექსტიდან
     look    — ავატარი: robe (ფერის სახელი css/kings.css-ში), beard (none/short/long/grey), item (sword/scroll)
   ========================================================== */

(function () {
  "use strict";

  const TREES = [
    {
      id: "united",
      title: "ერთიანი სამეფო",
      rulers: [
        { id: "bagrat3", name: "ბაგრატ III", years: "975–1014", row: 0, course: "grade-8", lesson: "g8-l21",
          look: { robe: "purple", beard: "short" },
          fact: "გურანდუხტის ვაჟი და ტაოს კურაპალატის, დავით III-ის, შვილობილი. 1008 წელს ქართლის მეფეც გახდა — მისი მეფობის დროს გაერთიანდა საქართველო." },
        { id: "giorgi1", name: "გიორგი I", years: "1014–1027", row: 1, parent: "bagrat3", course: "grade-8", lesson: "g8-l22",
          look: { robe: "red", beard: "none" },
          fact: "1021–1022 წლებში ბიზანტიასთან ომი წამოიწყო." },
        { id: "bagrat4", name: "ბაგრატ IV", years: "1027–1072", row: 2, parent: "giorgi1", course: "grade-8", lesson: "g8-l22",
          look: { robe: "green", beard: "long" },
          fact: "მეფობდა ბიზანტიასთან რთული ურთიერთობისა და ლიპარიტ ბაღვაშთან დაპირისპირების დროს." },
        { id: "giorgi2", name: "გიორგი II", years: "1072–1089", row: 3, parent: "bagrat4", course: "grade-8", lesson: "g8-l26",
          look: { robe: "brown", beard: "short" },
          fact: "„დიდი თურქობის“ დროს, 1083 წელს, სელჩუკებს ხარკის გადახდაზე დათანხმდა." },
        { id: "david4", name: "დავით IV", epithet: "აღმაშენებელი", years: "1089–1125", row: 4, parent: "giorgi2", course: "grade-8", lesson: "g8-l31",
          look: { robe: "red", beard: "long", item: "sword" },
          fact: "1121 წელს დიდგორთან გაიმარჯვა, 1122 წელს თბილისი აიღო. დაკრძალულია გელათის მონასტერში." },
        { id: "demetre1", name: "დემეტრე I", years: "1125–1156", row: 5, parent: "david4", course: "grade-8", lesson: "g8-l33",
          look: { robe: "blue", beard: "grey" },
          fact: "თურქებთან თითქმის განუწყვეტლივ იბრძოდა, მათ შორის — ანისისთვის." },
        { id: "david5", name: "დავით V", years: "1155", row: 6, parent: "demetre1", course: "grade-8", lesson: "g8-l33",
          look: { robe: "olive", beard: "none" },
          fact: "მამის სიცოცხლეშივე გამეფდა, მაგრამ მალე გარდაიცვალა. ტახტი დემეტრემ დაიბრუნა, შემდეგ კი უმცროსმა ძემ, გიორგი III-მ, დაიკავა." },
        { id: "giorgi3", name: "გიორგი III", years: "1156–1184", row: 6, parent: "demetre1", course: "grade-8", lesson: "g8-l33",
          look: { robe: "wine", beard: "long" },
          fact: "1178 წელს ასული, თამარი, თანამოსაყდრედ — თანამმართველად — დასვა." },
        { id: "tamar", name: "თამარი", epithet: "მეფე", queen: true, years: "1184–1213", row: 7, parent: "giorgi3", course: "grade-8", lesson: "g8-l34",
          look: { robe: "red", item: "scroll" },
          fact: "მამასთან ერთად მეფობდა 1178 წლიდან. მისი მეფობა ქართული კულტურის „ოქროს ხანად“ მოიხსენიება." },
        { id: "lasha", name: "გიორგი IV", epithet: "ლაშა", years: "1213–1223", row: 8, parent: "tamar", course: "grade-8", lesson: "g8-l40",
          look: { robe: "teal", beard: "none" },
          fact: "თამარის ვაჟი. მისი მეფობის ბოლოს საქართველოს პირველად მიადგნენ მონღოლები." },
        { id: "rusudan", name: "რუსუდანი", queen: true, years: "1223–1245", row: 8, parent: "tamar", course: "grade-8", lesson: "g8-l40",
          look: { robe: "violet" },
          fact: "თამარის ასული. ჯალალ ად-დინმა თბილისი გადაწვა და სამეფო კარი ქუთაისში გადავიდა." },
        { id: "ulu", name: "დავით VII", epithet: "ულუ", years: "1247–1270", row: 9, parent: "lasha", course: "grade-8", lesson: "g8-l42",
          look: { robe: "rust", beard: "short" },
          fact: "ლაშა-გიორგის ვაჟი. თავიდან ორივე დავითი თბილისში ერთად მეფობდა — სიგელებს ერთად აწერდნენ ხელს." },
        { id: "narin", name: "დავით VI", epithet: "ნარინი", years: "1245–1293", row: 9, parent: "rusudan", course: "grade-8", lesson: "g8-l42",
          look: { robe: "pine", beard: "short" },
          fact: "რუსუდანის ვაჟი. 1259 წელს მონღოლების წინააღმდეგ აჯანყდა და დასავლეთ საქართველოში გადავიდა." },
      ],
    },
  ];

  window.IMS_KINGS = Object.freeze({ TREES });
})();
