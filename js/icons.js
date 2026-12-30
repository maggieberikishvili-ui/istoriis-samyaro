/* ==========================================================
   Edubba - საკუთარი ხატულები: სიცოცხლე, XP, სერია
   ----------------------------------------------------------
   ემოჯის (❤️ ⚡ 🔥) ნაცვლად - ერთი SVG „სპრაიტი“, რომელიც გვერდზე ერთხელ ჩაიწერება:
     ic-heart  - ლაჟვარდის გული (ოქროსფერი ნაპერწკლები, ღია ძარღვი)
     ic-xp     - ქერის თავთავი: ნისაბას, წერისა და მარცვლეულის ქალღმერთის უძველესი ნიშანი
     ic-streak - ჩირაღდანი წითელი ცეცხლით
     ic-day    - დღე: მზე ორ მთას შორის (ლურსმნული ნიშნის UD-ს - „მზე, დღე, სინათლე“ - მსგავსად)
     ic-night  - ღამე: მთა და ინანას რვაქიმიანი ვარსკვლავი (თქმულება „ინანა და ებიხი“)
     ic-broken - გატეხილი ლაჟვარდის გული (სიცოცხლეები ამოიწურა)
     ic-user, ic-chart, ic-logout - მენიუს ხაზოვანი ნიშნები (ტექსტის ფერით)
     ic-menu, ic-path, ic-games, ic-jar, ic-redo, ic-scroll, ic-crown - დაფის მენიუს ხაზოვანი ნიშნები (24×24)
     ic-close, ic-full, ic-back, ic-next, ic-tune - მრგვალი ღილაკების ნიშნები (.rd, css/global.css)
     ic-student, ic-exam, ic-teacher, ic-mail, ic-lock, ic-eye, ic-eye-off, ic-guest, ic-install,
     ic-course, ic-source, ic-map, ic-dingir - შესვლის გვერდისა და ზოგადი ხაზოვანი ნიშნები (24×24, თხელი ხაზი)
     ic-tick … ic-star-full - ემოჯისა და აკრეფილი სიმბოლოების (✓ ▾ 🔊 💡 🏆 🎲 …) ნაცვლად
   ერთი მნიშვნელობა - ერთი ხატულა ყველა გვერდზე; სია - CLAUDE.md, „ხატულები“.
   HTML-ში:  <svg class="ims-icon" aria-hidden="true" focusable="false"><use href="#ic-heart"></use></svg>
   JS-ში:    IMS_ICONS.el("heart")  - იგივე <svg> ელემენტი
   ფერები - css/icons.css (--gem-lapis-*, --gem-gold-*, --ic-*), ორივე რეჟიმში ერთი (ფიზიკური ნივთებია).
   ========================================================== */
(function () {
  "use strict";

  const NS = "http://www.w3.org/2000/svg";
  const HEART = "M16 28C7 21.5 3 16 3 11a6.5 6.5 0 0 1 13-1.5A6.5 6.5 0 0 1 29 11c0 5-4 10.5-13 17Z";

  const CRACK = "M16 9.5 13.4 14 17.6 18 14.4 22.2 16 28";
  const CRACK_LEFT = "M0 0H16V9.5L13.4 14 17.6 18 14.4 22.2 16 28V32H0Z";
  const CRACK_RIGHT = "M32 0H16V9.5L13.4 14 17.6 18 14.4 22.2 16 28V32H32Z";
  const STAR8 = "M16 .8 17.03 4.31 20.24 2.56 18.49 5.77 22 6.8 18.49 7.83 20.24 11.04 17.03 9.29 16 12.8 14.97 9.29 11.76 11.04 13.51 7.83 10 6.8 13.51 5.77 11.76 2.56 14.97 4.31Z";

  const SPRITE =
    "<defs>" +
    '<radialGradient id="icG-lapis" class="ic-k--lapis" cx=".35" cy=".3" r=".85"><stop offset="0" class="ic-s-hi"/><stop offset=".5" class="ic-s-mid"/><stop offset="1" class="ic-s-lo"/></radialGradient>' +
    '<linearGradient id="icG-gold" class="ic-k--gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" class="ic-s-hi"/><stop offset=".5" class="ic-s-mid"/><stop offset="1" class="ic-s-lo"/></linearGradient>' +
    '<radialGradient id="icG-fire" class="ic-k--fire" cx=".5" cy=".8" r=".8"><stop offset="0" class="ic-s-hi"/><stop offset=".45" class="ic-s-mid"/><stop offset="1" class="ic-s-lo"/></radialGradient>' +
    '<radialGradient id="icG-sun" class="ic-k--gold" cx=".38" cy=".35" r=".75"><stop offset="0" class="ic-s-hi"/><stop offset=".55" class="ic-s-mid"/><stop offset="1" class="ic-s-lo"/></radialGradient>' +
    '<linearGradient id="icG-clay" class="ic-k--clay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="ic-s-hi"/><stop offset=".55" class="ic-s-mid"/><stop offset="1" class="ic-s-lo"/></linearGradient>' +
    '<linearGradient id="icG-dusk" class="ic-k--dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="ic-s-hi"/><stop offset=".55" class="ic-s-mid"/><stop offset="1" class="ic-s-lo"/></linearGradient>' +
    '<clipPath id="icC-left"><path d="' + CRACK_LEFT + '"/></clipPath>' +
    '<clipPath id="icC-right"><path d="' + CRACK_RIGHT + '"/></clipPath>' +
    "</defs>" +
    // სიცოცხლე - ლაჟვარდის გული
    '<symbol id="ic-heart" viewBox="0 0 32 32">' +
    '<path fill="url(#icG-lapis)" class="ic-edge ic-edge--lapis" d="' + HEART + '"/>' +
    '<path class="ic-vein" d="M7 14c3 .5 5 2.5 7 2.2s3.5-2 6-1.6M12 21c2-1 4-.6 6-1.4"/>' +
    '<circle class="ic-fleck" cx="11" cy="16.5" r=".9"/><circle class="ic-fleck" cx="19.5" cy="12.5" r=".8"/>' +
    '<circle class="ic-fleck" cx="17" cy="20.5" r=".7"/><circle class="ic-fleck" cx="23" cy="15" r=".6"/>' +
    '<ellipse class="ic-shine" cx="10" cy="9.5" rx="3.2" ry="2" transform="rotate(-25 10 9.5)"/>' +
    '<circle class="ic-shine" cx="22.5" cy="9" r="1"/>' +
    "</symbol>" +
    // XP - ქერის თავთავი
    '<symbol id="ic-xp" viewBox="0 0 32 32">' +
    '<path class="ic-stem" d="M16 30V7"/>' +
    '<g fill="url(#icG-gold)" class="ic-edge ic-edge--gold">' +
    '<ellipse cx="13.4" cy="23" rx="2.1" ry="3.4" transform="rotate(-28 13.4 23)"/><ellipse cx="18.6" cy="23" rx="2.1" ry="3.4" transform="rotate(28 18.6 23)"/>' +
    '<ellipse cx="13.4" cy="17.6" rx="2.1" ry="3.4" transform="rotate(-28 13.4 17.6)"/><ellipse cx="18.6" cy="17.6" rx="2.1" ry="3.4" transform="rotate(28 18.6 17.6)"/>' +
    '<ellipse cx="13.6" cy="12.3" rx="2" ry="3.2" transform="rotate(-26 13.6 12.3)"/><ellipse cx="18.4" cy="12.3" rx="2" ry="3.2" transform="rotate(26 18.4 12.3)"/>' +
    '<ellipse cx="16" cy="7.4" rx="1.9" ry="3.2"/>' +
    "</g>" +
    '<path class="ic-awn" d="M12 9.5 8.5 3M20 9.5 23.5 3M11.6 14.8 7 9M20.4 14.8 25 9M16 4.4V1"/>' +
    "</symbol>" +
    // სერია - ჩირაღდანი (ჰორიზონტალურად გაფართოებული, რომ პატარა ზომაზეც იკითხებოდეს)
    '<symbol id="ic-streak" viewBox="0 0 32 32"><g transform="matrix(1.45 0 0 1 -7.2 0)">' +
    '<path class="ic-wood" d="M13.6 17h4.8l-1.3 13h-2.2Z"/>' +
    '<rect x="12.5" y="15.5" width="7" height="3" rx="1.2" fill="url(#icG-gold)" class="ic-edge ic-edge--gold"/>' +
    '<path fill="url(#icG-fire)" d="M16 2c1 3.5 5.5 5.5 5.5 9.5A5.5 5.5 0 0 1 10.5 11.5c0-2 1-3.2 2.2-4.3.1 1.6.8 2.6 1.8 3C14 7.3 14.6 4.6 16 2Z"/>' +
    '<path class="ic-shine" d="M16 9.5c.8 1.5 2.3 2.4 2.3 4a2.3 2.3 0 0 1-4.6 0c0-1.4 1.4-2.4 2.3-4Z"/>' +
    "</g></symbol>" +
    // დღე - მზე ორ მთას შორის
    '<symbol id="ic-day" viewBox="0 0 32 32">' +
    '<path class="ic-ray" d="M16 6.5v3M9.8 9l1.8 2M22.2 9l-1.8 2"/>' +
    '<circle cx="16" cy="20" r="7.5" fill="url(#icG-sun)" class="ic-edge ic-edge--gold"/>' +
    '<path fill="url(#icG-clay)" class="ic-edge ic-edge--clay" d="M1 28.5C3.5 22 5.5 15 7.5 15S11.5 21.5 16 24.5C20.5 21.5 22.5 15 24.5 15S28.5 22 31 28.5Z"/>' +
    "</symbol>" +
    // ღამე - მთა (ებიხი) და ინანას ვარსკვლავი
    '<symbol id="ic-night" viewBox="0 0 32 32">' +
    '<path fill="url(#icG-sun)" class="ic-star" d="' + STAR8 + '"/>' +
    '<path fill="url(#icG-dusk)" class="ic-edge ic-edge--dusk" d="M1 28.5C6.5 22.5 10.5 15 16 15S25.5 22.5 31 28.5Z"/>' +
    "</symbol>" +
    // გატეხილი გული - ორი ნახევარი ბზარის ხაზით
    '<symbol id="ic-broken" viewBox="0 0 32 32">' +
    '<g class="ic-half ic-half--l" clip-path="url(#icC-left)">' +
    '<path fill="url(#icG-lapis)" class="ic-edge ic-edge--lapis" d="' + HEART + '"/>' +
    '<path class="ic-crack" d="' + CRACK + '"/>' +
    '<circle class="ic-fleck" cx="9" cy="15" r=".8"/><circle class="ic-fleck" cx="12" cy="20" r=".6"/>' +
    '<ellipse class="ic-shine" cx="9.5" cy="9.5" rx="3" ry="1.8" transform="rotate(-25 9.5 9.5)"/>' +
    "</g>" +
    '<g class="ic-half ic-half--r" clip-path="url(#icC-right)">' +
    '<path fill="url(#icG-lapis)" class="ic-edge ic-edge--lapis" d="' + HEART + '"/>' +
    '<path class="ic-crack" d="' + CRACK + '"/>' +
    '<circle class="ic-fleck" cx="21" cy="13" r=".8"/><circle class="ic-fleck" cx="22.5" cy="17.5" r=".6"/>' +
    "</g></symbol>" +
    // მენიუს ხაზოვანი ნიშნები
    '<symbol id="ic-class" viewBox="0 0 32 32"><circle class="ic-line" cx="16" cy="10.5" r="4.2"/><path class="ic-line" d="M8 26.5c.8-5.4 4-8.2 8-8.2s7.2 2.8 8 8.2"/><path class="ic-line" d="M9 13.6a3.2 3.2 0 1 1 .4-6M2.5 22c.5-2.8 1.9-4.6 4-5.3M23 13.6a3.2 3.2 0 1 0-.4-6M29.5 22c-.5-2.8-1.9-4.6-4-5.3"/></symbol>' +
    '<symbol id="ic-user" viewBox="0 0 32 32"><circle class="ic-line" cx="16" cy="11" r="5.5"/><path class="ic-line" d="M5.5 28c1.5-6 5.5-9 10.5-9s9 3 10.5 9"/></symbol>' +
    '<symbol id="ic-chart" viewBox="0 0 32 32"><path class="ic-line" d="M5 27h22M9 27V17M16 27V8M23 27V13"/></symbol>' +
    '<symbol id="ic-logout" viewBox="0 0 32 32"><path class="ic-line" d="M18 27H8V9a5 5 0 0 1 10 0v4M5 27h15M14 19h14M24 15l4 4-4 4"/></symbol>' +
    // დაფის მენიუ: ბილიკი, თამაშები, საგანძური (ქილა), შეცდომები, რვეული (გრაგნილი), მეფეები (გვირგვინი)
    '<symbol id="ic-menu" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M4 6.5h16M4 12h16M4 17.5h16"/></symbol>' +
    '<symbol id="ic-path" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M5 20c0-5 7-4 7-9s7-4 7-8M5 20h.01M19 3h.01M3 20h4M17 3h4"/></symbol>' +
    '<symbol id="ic-games" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01"/></symbol>' +
    '<symbol id="ic-jar" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M9 3h6M10 3v3C6 8 5 12 6.5 16 7.6 19 9.6 21 12 21s4.4-2 5.5-5C19 12 18 8 14 6V3M7 12h10"/></symbol>' +
    '<symbol id="ic-redo" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.3L4 15M4 20v-5h5"/></symbol>' +
    '<symbol id="ic-scroll" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M7 4h11a2 2 0 0 1 0 4h-1v10a2 2 0 0 1-2 2H6a2 2 0 0 1 0-4h1zM7 16V4a2 2 0 0 0-2 2v1h2M10 9h5M10 12h5"/></symbol>' +
    '<symbol id="ic-crown" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M4 18h16M4 18 3 7l5 4 4-6 4 6 5-4-1 11"/></symbol>' +
    // შესვლა/რეგისტრაცია და ზოგადი ნიშნები (ხაზოვანი, 24×24, ძველი აღმოსავლეთის ნივთები; დრაფტი brand/ui-drafts/auth-look.html)
    '<symbol id="ic-student" viewBox="0 0 24 24"><g class="ic-line ic-line--thin"><rect x="3.5" y="3" width="11" height="15.5" rx="2.6"/><path d="M6.5 7.5h1.8l-.9 1.2M10 7.5h2M6.5 11h5M6.5 14h3.5"/><path d="M13.5 21 21 9.6"/><path class="ic-fill" d="M20.4 8.4l1.9-1.1-.2 2.2z"/></g></symbol>' +
    '<symbol id="ic-exam" viewBox="0 0 24 24"><g class="ic-line ic-line--thin"><ellipse cx="7" cy="5.5" rx="3.3" ry="1.6"/><path d="M3.7 5.5v9c0 .9 1.5 1.6 3.3 1.6s3.3-.7 3.3-1.6v-9"/><path d="M5.3 8.5v4.5M8.7 8.5v4.5"/><rect x="12.5" y="10" width="8.5" height="9.5" rx="1.2"/><path d="M14.7 12.5v4.5M17 12.5l1.6 2.2-1.6 2.3"/><path d="M10.5 18.5h2"/></g></symbol>' +
    '<symbol id="ic-teacher" viewBox="0 0 24 24"><g class="ic-line ic-line--thin"><path d="M3 21h18M5 21V10.5a7 7 0 0 1 14 0V21"/><rect x="8.5" y="10.5" width="7" height="6" rx="1"/><path d="M10.3 12.7h3.4M10.3 14.6h2.2"/><path d="M12 3.5V2"/></g></symbol>' +
    '<symbol id="ic-mail" viewBox="0 0 24 24"><g class="ic-line ic-line--thin"><rect x="3" y="5.5" width="18" height="13.5" rx="3"/><path d="M3.8 7.5 12 13l8.2-5.5"/><circle cx="12" cy="15.6" r="1.5"/></g></symbol>' +
    '<symbol id="ic-lock" viewBox="0 0 24 24"><g class="ic-line ic-line--thin"><rect x="4.5" y="10.5" width="15" height="10" rx="2.6"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/><path d="M12 13.2v4.6M9.7 15.5h4.6M10.4 13.9l3.2 3.2M13.6 13.9l-3.2 3.2"/></g></symbol>' +
    '<symbol id="ic-eye" viewBox="0 0 24 24"><g class="ic-line ic-line--thin"><path d="M2.5 13.5s3.4-5.5 9.5-5.5 9.5 5.5 9.5 5.5-3.4 5.5-9.5 5.5-9.5-5.5-9.5-5.5Z"/><circle cx="12" cy="13.5" r="2.8"/><path d="M5 5.6c4.4-2.2 9.6-2.2 14 0"/></g></symbol>' +
    '<symbol id="ic-eye-off" viewBox="0 0 24 24"><g class="ic-line ic-line--thin"><path d="M2.5 13.5s3.4-5.5 9.5-5.5 9.5 5.5 9.5 5.5-3.4 5.5-9.5 5.5-9.5-5.5-9.5-5.5Z"/><path d="M5 5.6c4.4-2.2 9.6-2.2 14 0"/><path d="M4 21 20 5"/></g></symbol>' +
    '<symbol id="ic-guest" viewBox="0 0 24 24"><g class="ic-line ic-line--thin"><path d="M3 21h18M5.5 21V9a6.5 6.5 0 0 1 13 0v12"/><path d="M9 21v-7.5l5-1.8V21"/><circle class="ic-fill" cx="12.6" cy="16.4" r=".9"/></g></symbol>' +
    '<symbol id="ic-install" viewBox="0 0 24 24"><g class="ic-line ic-line--thin"><rect x="5.5" y="2.5" width="13" height="19" rx="3"/><path d="M12 6.5v7.5M9 11.2l3 3 3-3"/><path d="M9.5 18h5"/></g></symbol>' +
    '<symbol id="ic-course" viewBox="0 0 24 24"><g class="ic-line ic-line--thin"><path d="M12 3.5 20 8l-8 4.5L4 8z"/><path d="M4 12l8 4.5 8-4.5M4 16l8 4.5 8-4.5"/></g></symbol>' +
    '<symbol id="ic-source" viewBox="0 0 24 24"><g class="ic-line ic-line--thin"><path d="M7 4h10.5a2.5 2.5 0 0 1 0 5H17v9.5a2.5 2.5 0 0 1-2.5 2.5H6"/><path d="M7 4a2.5 2.5 0 0 0-2.5 2.5V9H7M6 21a2.5 2.5 0 0 1 0-5h8.5"/><path d="M9.5 9.5h5M9.5 12.5h5"/></g></symbol>' +
    '<symbol id="ic-map" viewBox="0 0 24 24"><g class="ic-line ic-line--thin"><path d="M3 6.5l6-2.5 6 2.5 6-2.5v13.5L15 20l-6-2.5L3 20z"/><path d="M9 4v13.5M15 6.5V20"/></g></symbol>' +
    '<symbol id="ic-dingir" viewBox="0 0 24 24"><g class="ic-line ic-line--thin"><g transform="translate(12.2 12.2)"><g transform="rotate(0)"><path d="M0 -5V10"/><path class="ic-fill" d="M-2.6 -10.4Q0 -9.9 2.6 -10.4Q.9 -8.3.5 -4.6H-.5Q-.9 -8.3-2.6 -10.4Z"/></g><g transform="rotate(-45)"><path d="M0 -5V10"/><path class="ic-fill" d="M-2.6 -10.4Q0 -9.9 2.6 -10.4Q.9 -8.3.5 -4.6H-.5Q-.9 -8.3-2.6 -10.4Z"/></g><g transform="rotate(-90)"><path d="M0 -5V10"/><path class="ic-fill" d="M-2.6 -10.4Q0 -9.9 2.6 -10.4Q.9 -8.3.5 -4.6H-.5Q-.9 -8.3-2.6 -10.4Z"/></g><g transform="rotate(-135)"><path d="M0 -5V10"/><path class="ic-fill" d="M-2.6 -10.4Q0 -9.9 2.6 -10.4Q.9 -8.3.5 -4.6H-.5Q-.9 -8.3-2.6 -10.4Z"/></g></g></g></symbol>' +
    // მრგვალი ღილაკები: გასვლა, მთელი ეკრანი, უკან, წინ, პარამეტრები
    '<symbol id="ic-close" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M6 6l12 12M18 6 6 18"/></symbol>' +
    '<symbol id="ic-full" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></symbol>' +
    '<symbol id="ic-back" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M19 12H5M11 6l-6 6 6 6"/></symbol>' +
    '<symbol id="ic-next" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M5 12h14M13 6l6 6-6 6"/></symbol>' +
    '<symbol id="ic-tune" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M4 7h10M18 7h2M4 17h4M12 17h8M16 5v4M10 15v4"/></symbol>' +
    // თამაშები, რვეული, პროგრესი (ბარათების ნიშნები)
    '<symbol id="ic-timer" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M12 8v5l3 2M9.5 2.5h5M12 5a8 8 0 1 1 0 16 8 8 0 0 1 0-16z"/></symbol>' +
    '<symbol id="ic-cards" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M9 7h9a1.5 1.5 0 0 1 1.5 1.5v11A1.5 1.5 0 0 1 18 21H9a1.5 1.5 0 0 1-1.5-1.5v-11A1.5 1.5 0 0 1 9 7zM4.5 16V5A1.5 1.5 0 0 1 6 3.5h9M13.5 11.5l2.3 2.5-2.3 2.5-2.3-2.5z"/></symbol>' +
    '<symbol id="ic-bricks" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M3 5h18v14H3zM3 9.7h18M3 14.3h18M9 5v4.7M15 9.7v4.6M9 14.3V19M6 9.7v4.6"/></symbol>' +
    '<symbol id="ic-mask" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M5 5c4.5 1.5 9.5 1.5 14 0v7c0 4.5-3.2 7.5-7 8.7-3.8-1.2-7-4.2-7-8.7zM8.7 10.5h1.8M13.5 10.5h1.8M9.3 14.7c1.7 1.4 3.7 1.4 5.4 0"/></symbol>' +
    '<symbol id="ic-lens" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M10.5 4a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13zM15.3 15.3l5.2 5.2"/></symbol>' +
    '<symbol id="ic-ur" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M5 3.5h14A1.5 1.5 0 0 1 20.5 5v14a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19V5A1.5 1.5 0 0 1 5 3.5zM12 7v10M7 12h10M8.5 8.5l7 7M15.5 8.5l-7 7"/></symbol>' +
    '<symbol id="ic-doc" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M13 20.5H6.5A1.5 1.5 0 0 1 5 19V5a1.5 1.5 0 0 1 1.5-1.5H14l4 4V10M8.5 8.5h4M8.5 12H11M15.5 12.5a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM17.7 17.7l2.3 2.3"/></symbol>' +
    '<symbol id="ic-star" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M12 3.5l2.5 5.6 6 .6-4.5 4.1 1.3 6-5.3-3.1-5.3 3.1 1.3-6-4.5-4.1 6-.6z"/></symbol>' +
    '<symbol id="ic-pencil" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M5 19l.9-3.8L16 5.1a1.7 1.7 0 0 1 2.4 0l.5.5a1.7 1.7 0 0 1 0 2.4L8.8 18.1zM14 7l3 3"/></symbol>' +
    '<symbol id="ic-trash" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M5 7h14M10 4h4M7 7l.8 12.2a1 1 0 0 0 1 .8h6.4a1 1 0 0 0 1-.8L17 7M10.5 11v5M13.5 11v5"/></symbol>' +
    '<symbol id="ic-check" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M12 4a8 8 0 1 1 0 16 8 8 0 0 1 0-16zM8.5 12.3l2.4 2.4 4.6-5"/></symbol>' +
    '<symbol id="ic-days" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M5 6h14v13.5H5zM5 10.5h14M8.5 3.5V7M15.5 3.5V7M9 14.8l2 2 4-3.8"/></symbol>' +
    '<symbol id="ic-send" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M12 15V4M8 7.5l4-4 4 4M6 12H5v8h14v-8h-1"/></symbol>' +
    // ნიშნები ემოჯისა და აკრეფილი სიმბოლოების ნაცვლად (გაკვეთილი, თამაშები, საკლასო თამაშები)
    '<symbol id="ic-tick" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M5 12.8l4.4 4.4L19 7.5"/></symbol>' +
    '<symbol id="ic-almost" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M4.5 10c2.4-2.6 5-2.6 7.5-.6s5.1 2 7.5-.6M4.5 15.6c2.4-2.6 5-2.6 7.5-.6s5.1 2 7.5-.6"/></symbol>' +
    '<symbol id="ic-caret" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M7 10l5 5 5-5"/></symbol>' +
    '<symbol id="ic-up" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M12 19V5M6 11l6-6 6 6"/></symbol>' +
    '<symbol id="ic-down" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M12 5v14M6 13l6 6 6-6"/></symbol>' +
    '<symbol id="ic-sound" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M4 9.5h3.5L12 5.5v13l-4.5-4H4zM15.5 9.2a4 4 0 0 1 0 5.6M18 6.6a7.6 7.6 0 0 1 0 10.8"/></symbol>' +
    '<symbol id="ic-pause" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M8.5 5.5v13M15.5 5.5v13"/></symbol>' +
    '<symbol id="ic-lamp" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M3.5 13h12.2c1.9 0 3.6-.9 4.8-2.4-.3 4.6-3.7 7.9-8.6 7.9-4.6 0-8-2.2-8.4-5.5zM8.5 21h7M20 7.8c-1.1-1-1-2.4.1-4.3 1.2 1.9 1.2 3.3-.1 4.3zM8.3 13c0-1.6 1.1-2.6 2.6-2.6s2.6 1 2.6 2.6"/></symbol>' +
    '<symbol id="ic-trophy" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M7.5 4h9v5.2a4.5 4.5 0 0 1-9 0zM7.5 5.8H4.3c0 3 1.3 4.9 3.8 5.3M16.5 5.8h3.2c0 3-1.3 4.9-3.8 5.3M12 13.8v3.4M8.3 20.2c0-1.9 1.5-3 3.7-3s3.7 1.1 3.7 3z"/></symbol>' +
    '<symbol id="ic-flag" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M6 21V3.5M6 4.5c4-2 7.5 2 12.5 0v8.8c-5 2-8.5-2-12.5 0"/></symbol>' +
    '<symbol id="ic-die" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M12 3.5 3 18.5c5.5 2.3 12.5 2.3 18 0z"/><path class="ic-fill" d="M12 3.5 8 10.2l4 1.6 4-1.6z"/></symbol>' +
    '<symbol id="ic-sand" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M6.5 3.5h11M6.5 20.5h11M8 3.5c0 4.7 4 5.5 4 8.5s-4 3.8-4 8.5M16 3.5c0 4.7-4 5.5-4 8.5s4 3.8 4 8.5"/></symbol>' +
    '<symbol id="ic-duo" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M8.5 5a3.2 3.2 0 1 1 0 6.4 3.2 3.2 0 0 1 0-6.4zM2.8 19.5c.4-3.6 2.7-5.4 5.7-5.4s5.3 1.8 5.7 5.4M15.2 5.3a3.2 3.2 0 1 1 1 6M17.3 14.3c2.2.5 3.6 2.2 3.9 5.2"/></symbol>' +
    '<symbol id="ic-tap" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M9.5 12.5V6a1.6 1.6 0 0 1 3.2 0v5l4.6 1.1c1.3.3 2 1.4 1.8 2.7L18.3 20h-7.2l-4.2-5c-.9-1.2.7-2.6 1.9-1.6zM6.8 7.6a4.4 4.4 0 0 1 8.6 0"/></symbol>' +
    '<symbol id="ic-burst" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M12 3v4.3M12 16.7V21M3 12h4.3M16.7 12H21M5.6 5.6l3 3M15.4 15.4l3 3M18.4 5.6l-3 3M8.6 15.4l-3 3"/></symbol>' +
    '<symbol id="ic-screen" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M4.5 4.5h15a1 1 0 0 1 1 1v9.5a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1V5.5a1 1 0 0 1 1-1zM12 16v4M8 20h8M8.5 9v1.5M15.5 9v1.5"/></symbol>' +
    '<symbol id="ic-rosette" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M12 9.3a2.7 2.7 0 1 1 0 5.4 2.7 2.7 0 0 1 0-5.4zM12 9.3c-1.9-2-1.9-4.3 0-6 1.9 1.7 1.9 4 0 6zM12 14.7c1.9 2 1.9 4.3 0 6-1.9-1.7-1.9-4 0-6zM9.3 12c-2 1.9-4.3 1.9-6 0 1.7-1.9 4-1.9 6 0zM14.7 12c2-1.9 4.3-1.9 6 0-1.7 1.9-4 1.9-6 0z"/></symbol>' +
    '<symbol id="ic-temple" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M3.5 9.5 12 4l8.5 5.5zM5.8 9.5V17M10 9.5V17M14 9.5V17M18.2 9.5V17M4.5 17h15M3 20h18"/></symbol>' +
    '<symbol id="ic-coins" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M12 4c4 0 6.5 1.2 6.5 2.8S16 9.6 12 9.6 5.5 8.4 5.5 6.8 8 4 12 4zM5.5 6.8v5.1c0 1.6 2.5 2.8 6.5 2.8s6.5-1.2 6.5-2.8V6.8M5.5 11.9V17c0 1.7 2.5 2.9 6.5 2.9s6.5-1.2 6.5-2.9v-5.1"/></symbol>' +
    '<symbol id="ic-swords" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M4 3.5h3l10 11.5M20 3.5h-3L7 15M5 13.5l5.5 5M19 13.5l-5.5 5M7.5 16.2 4 20.5M16.5 16.2l3.5 4.3"/></symbol>' +
    '<symbol id="ic-shield" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M12 3.5c2.3 1.6 4.8 2.3 7.5 2.3 0 7-2 11.7-7.5 14.7-5.5-3-7.5-7.7-7.5-14.7 2.7 0 5.2-.7 7.5-2.3zM12 8v8M8.5 11.5h7"/></symbol>' +
    '<symbol id="ic-fork" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M12 21v-6c0-4.5-6-3.5-6-10M12 15c0-4.5 6-3.5 6-10M3 8l3-3 3 3M15 8l3-3 3 3"/></symbol>' +
    '<symbol id="ic-talk" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M5.5 4.5h13A1.5 1.5 0 0 1 20 6v8.5a1.5 1.5 0 0 1-1.5 1.5H12l-4.5 4v-4h-2A1.5 1.5 0 0 1 4 14.5V6a1.5 1.5 0 0 1 1.5-1.5zM8 8.7h8M8 12h5"/></symbol>' +
    '<symbol id="ic-list" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M9.5 6.5H20M9.5 12H20M9.5 17.5H20M4.8 6.5h.01M4.8 12h.01M4.8 17.5h.01"/></symbol>' +
    '<symbol id="ic-brush" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M20 4l-7.5 7.5M9.3 9.8l4.9 4.9-3.4 5.8c-3 .3-5.8-.8-7.3-3.3 2.5-1.3 4.3-3.8 5.8-7.4zM7 15.5l2.5 4.7"/></symbol>' +
    '<symbol id="ic-place" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M12 21c-4.3-4.3-6.5-7.7-6.5-11a6.5 6.5 0 0 1 13 0c0 3.3-2.2 6.7-6.5 11zM12 7.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z"/></symbol>' +
    '<symbol id="ic-ask" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17zM9.6 9.7a2.5 2.5 0 1 1 3.7 2.2c-.9.5-1.3 1-1.3 1.9M12 16.7h.01"/></symbol>' +
    '<symbol id="ic-guide" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17zM15.8 8.2l-2.3 5.3-5.3 2.3 2.3-5.3z"/></symbol>' +
    '<symbol id="ic-test" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M6.5 3.5h11A1.5 1.5 0 0 1 19 5v14a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19V5a1.5 1.5 0 0 1 1.5-1.5zM8 8.5l1.2 1.2L11.3 7.5M8 14.5l1.2 1.2 2.1-2.2M14 8.7h2M14 14.7h2"/></symbol>' +
    '<symbol id="ic-warn" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M12 4.2 3.2 19.5h17.6zM12 10v4.5M12 17h.01"/></symbol>' +
    '<symbol id="ic-fort" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M5 20.5V8.5h14v12zM5 8.5V4.5h3v2h2.5v-2h3v2H16v-2h3v4M10 20.5v-4a2 2 0 0 1 4 0v4"/></symbol>' +
    '<symbol id="ic-book" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M12 6.5C10 5 7.3 4.5 3.5 4.5v13.5c3.8 0 6.5.5 8.5 2 2-1.5 4.7-2 8.5-2V4.5c-3.8 0-6.5.5-8.5 2zM12 6.5V20"/></symbol>' +
    '<symbol id="ic-union" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M9 7a5 5 0 1 1 0 10A5 5 0 0 1 9 7zM15 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10z"/></symbol>' +
    '<symbol id="ic-split" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M6.8 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM17.2 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM13.2 4l-2.4 16"/></symbol>' +
    '<symbol id="ic-globe" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17zM3.5 12h17M12 3.5c2.6 2.4 3.8 5.2 3.8 8.5s-1.2 6.1-3.8 8.5c-2.6-2.4-3.8-5.2-3.8-8.5s1.2-6.1 3.8-8.5z"/></symbol>' +
    '<symbol id="ic-scales" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M12 4v16M8 20h8M5 7h14M5 7l-2.5 6.5h5zM19 7l-2.5 6.5h5zM2.5 13.5a2.5 2.5 0 0 0 5 0M16.5 13.5a2.5 2.5 0 0 0 5 0"/></symbol>' +
    '<symbol id="ic-leaf" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M19.5 4.5C11 4 5.5 8 5.5 14.5c0 1.2.2 2.3.5 3.3 7.5.7 13-3.3 13.5-13.3zM4 21c1.5-5 5-8.5 10-11"/></symbol>' +
    '<symbol id="ic-bone" viewBox="0 0 24 24"><path class="ic-line ic-line--24" d="M8.3 13.3l5-5a2.4 2.4 0 1 1 3.7-2.2 2.4 2.4 0 1 1-1 4.6l-5 5a2.4 2.4 0 1 1-3.7 2.2 2.4 2.4 0 1 1 1-4.6z"/></symbol>' +
    '<symbol id="ic-spark" viewBox="0 0 24 24"><path class="ic-fill" d="M12 2.5c.9 5.7 3.2 8 9 9.5-5.8 1.5-8.1 3.8-9 9.5-.9-5.7-3.2-8-9-9.5 5.8-1.5 8.1-3.8 9-9.5z"/></symbol>' +
    '<symbol id="ic-star-full" viewBox="0 0 24 24"><path class="ic-fill" d="M12 3l2.7 5.9 6.4.7-4.8 4.3 1.4 6.3L12 17l-5.7 3.2 1.4-6.3-4.8-4.3 6.4-.7z"/></symbol>' +
    '<symbol id="ic-play" viewBox="0 0 24 24"><path class="ic-fill" d="M8 5.5v13l11-6.5z"/></symbol>';

  function inject() {
    if (document.getElementById("imsIcons")) return;
    const svg = document.createElementNS(NS, "svg");
    svg.id = "imsIcons";
    svg.setAttribute("class", "ims-icons-sprite");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    svg.innerHTML = SPRITE;
    document.body.prepend(svg);
  }

  /** ხატულის <svg> ელემენტი JS-ისთვის. name: "heart" | "xp" | "streak" | "day" | "night" | "broken" | … */
  function el(name, extraClass) {
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "ims-icon" + (extraClass ? " " + extraClass : ""));
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    const use = document.createElementNS(NS, "use");
    use.setAttribute("href", "#ic-" + name);
    svg.append(use);
    return svg;
  }

  if (document.body) inject();
  else document.addEventListener("DOMContentLoaded", inject);

  window.IMS_ICONS = Object.freeze({ el: el });
})();
