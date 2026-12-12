/* ავტორის ჩაწერის ხელსაწყო (tools/record.py) - ბარათის ტექსტი, მიკროფონი, შენახვა სერვერზე */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var data = null, flat = [], pos = 0;
  var stream = null, recorder = null, chunks = [], startedAt = 0, tick = null, analyser = null, raf = null;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function status(text, isError) {
    $("status").textContent = text || "";
    $("status").classList.toggle("is-error", !!isError);
  }

  function load(keep) {
    return fetch("/api/cards").then(function (r) { return r.json(); }).then(function (d) {
      data = d;
      flat = [];
      d.lessons.forEach(function (l) { l.cards.forEach(function (c) { flat.push({ lesson: l, card: c }); }); });
      $("course").textContent = d.course;
      if (!keep) {
        var first = flat.findIndex(function (x) { return !x.card.recorded || x.card.stale; });
        pos = first < 0 ? 0 : first;
      }
      renderList();
      renderCard();
    });
  }

  function renderList() {
    var list = $("list");
    list.replaceChildren();
    var idx = 0;
    data.lessons.forEach(function (l) {
      list.appendChild(el("h2", "", l.title));
      l.cards.forEach(function (c) {
        var my = idx++;
        var b = el("button", "card-link" + (my === pos ? " is-current" : ""));
        b.type = "button";
        b.appendChild(el("i", "dot " + (c.stale ? "dot--stale" : c.recorded ? "dot--rec" : "dot--tts")));
        b.appendChild(document.createTextNode((c.i + 1) + ". " + c.title));
        b.addEventListener("click", function () { if (!isRecording()) { pos = my; renderList(); renderCard(); } });
        list.appendChild(b);
      });
    });
  }

  function renderCard() {
    var x = flat[pos];
    var p = $("prompter");
    p.replaceChildren();
    p.appendChild(el("h2", "", x.card.title));
    var ul = el("ul");
    x.card.paragraphs.forEach(function (para) {
      para.split(/\n|•/).map(function (s) { return s.trim(); }).filter(Boolean).forEach(function (s) {
        ul.appendChild(el("li", "", s));
      });
    });
    p.appendChild(ul);
    if (x.card.fact) p.appendChild(el("p", "fact", "საინტერესო ფაქტი: " + x.card.fact));
    $("where").textContent = x.lesson.title + " · ბარათი " + (x.card.i + 1) + " (" + (pos + 1) + "/" + flat.length + ")";
    $("prevBtn").disabled = pos === 0;
    $("nextBtn").disabled = pos === flat.length - 1;
    showResult(x.card);
    status(x.card.stale ? "ბარათის ტექსტი ჩაწერის შემდეგ შეიცვალა - თავიდან ჩაწერე." : "");
  }

  function showResult(card) {
    var box = $("result");
    if (!card.file) { box.hidden = true; return; }
    box.hidden = false;
    $("resultLabel").textContent = card.recorded ? "შენი ჩანაწერი:" : "ახლა ჟღერს ხელოვნური ხმა:";
    $("player").src = "/" + card.file + "?t=" + Date.now();
    $("revertBtn").hidden = !card.recorded;
  }

  function isRecording() { return recorder && recorder.state === "recording"; }

  function getMic() {
    if (stream) return Promise.resolve(stream);
    return navigator.mediaDevices.getUserMedia({
      audio: { noiseSuppression: true, echoCancellation: true, autoGainControl: true, channelCount: 1 }
    }).then(function (s) {
      stream = s;
      var ctx = new AudioContext();
      analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      ctx.createMediaStreamSource(s).connect(analyser);
      return s;
    });
  }

  function meter() {
    var buf = new Uint8Array(analyser.fftSize);
    analyser.getByteTimeDomainData(buf);
    var peak = 0;
    for (var i = 0; i < buf.length; i++) peak = Math.max(peak, Math.abs(buf[i] - 128));
    var pct = Math.min(100, Math.round(peak / 128 * 140));
    $("meter").style.width = pct + "%"; // ლოკალური ხელსაწყოა - საიტის inline-სტილის წესი აქ არ ვრცელდება
    raf = requestAnimationFrame(meter);
  }

  function start() {
    getMic().then(function (s) {
      chunks = [];
      recorder = new MediaRecorder(s, { mimeType: "audio/webm;codecs=opus" });
      recorder.ondataavailable = function (e) { if (e.data.size) chunks.push(e.data); };
      recorder.onstop = save;
      recorder.start();
      startedAt = Date.now();
      tick = setInterval(function () {
        var s2 = Math.floor((Date.now() - startedAt) / 1000);
        $("timer").textContent = Math.floor(s2 / 60) + ":" + String(s2 % 60).padStart(2, "0");
      }, 250);
      meter();
      $("recBtn").textContent = "■ გაჩერება";
      $("recBtn").classList.add("is-recording");
      $("player").pause();
      status("იწერება… კითხვის დასრულების შემდეგ დააჭირე „გაჩერებას“ (ან ჰარს).");
    }).catch(function (e) { status("მიკროფონი ვერ ჩაირთო: " + e.message, true); });
  }

  function stop() {
    recorder.stop();
    clearInterval(tick);
    cancelAnimationFrame(raf);
    $("meter").style.width = "0";
    $("recBtn").textContent = "● ჩაწერა";
    $("recBtn").classList.remove("is-recording");
  }

  function save() {
    var x = flat[pos];
    var blob = new Blob(chunks, { type: "audio/webm" });
    if (Date.now() - startedAt < 1500) { status("ჩანაწერი ძალიან მოკლეა - არ შეინახა.", true); return; }
    status("ვამუშავებ (ხმაურის ჩახშობა, ხმის დონე)…");
    $("recBtn").disabled = true;
    var q = "?lesson=" + encodeURIComponent(x.lesson.id) + "&i=" + x.card.i + "&clean=" + ($("clean").checked ? 1 : 0);
    fetch("/api/save" + q, { method: "POST", headers: { "X-Recorder": "1" }, body: blob })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d.error) throw new Error(d.error);
        return load(true).then(function () {
          status("შენახულია ✓ მოუსმინე. თუ კარგია - „შემდეგი“, თუ არა - ჩაწერე თავიდან.");
          $("player").play();
        });
      })
      .catch(function (e) { status("ვერ შეინახა: " + e.message, true); })
      .then(function () { $("recBtn").disabled = false; });
  }

  function revert() {
    var x = flat[pos];
    status("ვაბრუნებ ხელოვნურ ხმას…");
    fetch("/api/delete?lesson=" + encodeURIComponent(x.lesson.id) + "&i=" + x.card.i, { method: "POST", headers: { "X-Recorder": "1" } })
      .then(function (r) { return r.json(); })
      .then(function (d) { if (d.error) throw new Error(d.error); return load(true); })
      .then(function () { status("ბარათს ისევ ხელოვნური ხმა აქვს."); })
      .catch(function (e) { status("ვერ მოხერხდა: " + e.message, true); });
  }

  function go(d) {
    if (isRecording()) return;
    pos = Math.max(0, Math.min(flat.length - 1, pos + d));
    renderList();
    renderCard();
  }

  $("recBtn").addEventListener("click", function () { if (isRecording()) stop(); else start(); });
  $("prevBtn").addEventListener("click", function () { go(-1); });
  $("nextBtn").addEventListener("click", function () { go(1); });
  $("revertBtn").addEventListener("click", revert);
  document.addEventListener("keydown", function (e) {
    if (e.target.tagName === "INPUT" || e.target.tagName === "AUDIO") return;
    if (e.code === "Space") { e.preventDefault(); if (!$("recBtn").disabled) $("recBtn").click(); }
    if (e.key === "ArrowRight") go(1);
    if (e.key === "ArrowLeft") go(-1);
  });

  load(false).catch(function (e) { status("სერვერი არ პასუხობს: " + e.message, true); });
})();
