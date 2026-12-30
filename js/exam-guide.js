/* ==========================================================
   ისტორიის სამყარო - „გამოცდის გზამკვლევი“ (exam-guide.html)
   ----------------------------------------------------------
   სტატიკური საინფორმაციო გვერდი აბიტურიენტებისთვის: ტექსტი
   HTML-შია, აქ - მხოლოდ დღე/ღამის გადამრთველი და ბურგერი.
   ========================================================== */

(function () {
  "use strict";
  const store = window.IMS_STORE;
  if (!store.requireAuth()) return;
  store.bindThemeToggle(document.getElementById("themeToggle"));
  window.IMS_SIDE.mountDrawer("guide"); // ტელეფონის ბურგერი
})();
