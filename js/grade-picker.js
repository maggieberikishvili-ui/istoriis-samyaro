/* ==========================================================
   Edubba - „კლასის შეცვლა“ (window.IMS_GRADE_PICKER)
   ----------------------------------------------------------
   მოსწავლე მხოლოდ თავის კლასს ხედავს (IMS_DATA.myCourses); კლასი იცვლება აქედან:
     choose(currentId)  - ფანჯარა კლასების სიით → Promise<კურსის id | null>
     change()           - იგივე + ინახავს (IMS_DATA.setGrade) და ხსნის ახალ „სახლს“
   იყენებს: დაფისა და კაბინეტის პროფილის მენიუ, სტუმრად შესვლა (index.html).
   სტილი - css/global.css (.confirm-dialog, .grade-pick). პროგრესი ყველა კლასში რჩება.
   ========================================================== */
(function () {
  "use strict";

  const { createEl } = window.IMS_UTILS;
  const data = window.IMS_DATA;

  function label(course) {
    if (course.mode === "exam") return "აბიტურიენტი";
    return course.short ? course.short[0] : course.title;
  }

  function choose(currentId) {
    return new Promise((resolve) => {
      const dialog = createEl("dialog", "confirm-dialog skin");
      dialog.setAttribute("aria-labelledby", "gradePickTitle");
      const title = createEl("h2", "confirm-dialog__title", "რომელ კლასში ხარ?");
      title.id = "gradePickTitle";
      const text = createEl("p", "confirm-dialog__text", currentId
        ? "აპი არჩეულ კლასზე გადავა. შენი პროგრესი ყველა კლასში შენახული რჩება."
        : "აპი შენს კლასზე გაიხსნება. კლასის შეცვლა მოგვიანებით პროფილის მენიუდან შეგიძლია.");

      let done = false;
      const close = (value) => {
        if (done) return;
        done = true;
        if (dialog.open) dialog.close();
        dialog.remove();
        resolve(value);
      };

      const list = createEl("div", "grade-pick");
      data.grades().forEach((course) => {
        const button = createEl("button", "grade-pick__item", label(course));
        button.type = "button";
        button.dataset.course = course.id;
        if (course.id === currentId) button.setAttribute("aria-current", "true");
        button.addEventListener("click", () => close(course.id));
        list.append(button);
      });

      const actions = createEl("div", "confirm-dialog__actions");
      const cancel = createEl("button", "btn btn--outline", "დახურვა");
      cancel.type = "button";
      cancel.addEventListener("click", () => close(null));
      actions.append(cancel);

      dialog.append(title, text, list, actions);
      dialog.addEventListener("click", (e) => { if (e.target === dialog) close(null); });
      dialog.addEventListener("close", () => close(null));
      document.body.append(dialog);
      dialog.showModal();
      (list.querySelector('[aria-current="true"]') || list.firstElementChild).focus();
    });
  }

  async function change() {
    const current = data.myGrade();
    const picked = await choose(current);
    if (!picked || picked === current) return;
    data.setGrade(picked);
    window.location.href = data.homeUrl(picked);
  }

  window.IMS_GRADE_PICKER = Object.freeze({ choose, change });
})();
