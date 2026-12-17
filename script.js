/* UNDRESSED — interaksi sisi klien (tanpa framework) */
(function () {
  "use strict";

  /* ---------- Navigasi seluler ---------- */
  var toggle = document.querySelector(".nav-toggle");
  var navLinks = document.querySelector(".nav-links");
  if (toggle && navLinks) {
    toggle.addEventListener("click", function () {
      var open = navLinks.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  /* ---------- Penanda anotasi foto ----------
     Klik/hover penanda bernomor pada foto menyorot catatan yang sesuai,
     dan sebaliknya. Pasangan dihubungkan lewat atribut data-note. */
  var markers = Array.prototype.slice.call(document.querySelectorAll(".marker"));
  var notes = Array.prototype.slice.call(document.querySelectorAll(".annot-notes li"));
  function activateNote(id) {
    markers.forEach(function (m) { m.classList.toggle("active", m.dataset.note === id); });
    notes.forEach(function (n) { n.classList.toggle("active", n.dataset.note === id); });
  }
  markers.forEach(function (m) {
    m.addEventListener("click", function () { activateNote(m.dataset.note); });
    m.addEventListener("mouseenter", function () { activateNote(m.dataset.note); });
    m.addEventListener("focus", function () { activateNote(m.dataset.note); });
  });
  notes.forEach(function (n) {
    n.addEventListener("click", function () { activateNote(n.dataset.note); });
    n.addEventListener("mouseenter", function () { activateNote(n.dataset.note); });
  });
  if (markers.length) activateNote(markers[0].dataset.note);

  /* ---------- Slider before–after ----------
     Seret pegangan (atau gunakan slider aksesibel) untuk membandingkan
     dua versi foto: "Versi Siaran" vs "Bidikan Mentah". */
  document.querySelectorAll(".ba").forEach(function (ba) {
    var top = ba.querySelector(".ba-top");
    var handle = ba.querySelector(".ba-handle");
    var range = ba.querySelector('input[type="range"]');
    function setPos(pct) {
      pct = Math.max(2, Math.min(98, pct));
      top.style.clipPath = "inset(0 " + (100 - pct) + "% 0 0)";
      handle.style.left = pct + "%";
      if (range) range.value = pct;
    }
    function fromEvent(e) {
      var r = ba.getBoundingClientRect();
      var x = (e.touches ? e.touches[0].clientX : e.clientX) - r.left;
      setPos((x / r.width) * 100);
    }
    var dragging = false;
    ba.addEventListener("pointerdown", function (e) {
      if (e.target === range) return;
      dragging = true; ba.setPointerCapture(e.pointerId); fromEvent(e);
    });
    ba.addEventListener("pointermove", function (e) { if (dragging) fromEvent(e); });
    ba.addEventListener("pointerup", function () { dragging = false; });
    ba.addEventListener("pointercancel", function () { dragging = false; });
    if (range) range.addEventListener("input", function () { setPos(parseFloat(range.value)); });
    setPos(50);
  });

  /* ---------- Carousel + lightbox ---------- */
  var lightbox = document.querySelector(".lightbox");
  document.querySelectorAll(".carousel").forEach(function (car) {
    var track = car.querySelector(".track");
    var slides = Array.prototype.slice.call(car.querySelectorAll(".slide"));
    var dotsWrap = car.querySelector(".dots");
    var idx = 0;
    var dots = slides.map(function (_, i) {
      var d = document.createElement("button");
      d.type = "button";
      d.setAttribute("aria-label", "Ke foto " + (i + 1));
      d.addEventListener("click", function () { go(i); });
      if (dotsWrap) dotsWrap.appendChild(d);
      return d;
    });
    function go(i) {
      idx = (i + slides.length) % slides.length;
      track.style.transform = "translateX(-" + idx * 100 + "%)";
      dots.forEach(function (d, j) { d.classList.toggle("active", j === idx); });
    }
    var prev = car.querySelector(".cbtn.prev");
    var next = car.querySelector(".cbtn.next");
    if (prev) prev.addEventListener("click", function () { go(idx - 1); });
    if (next) next.addEventListener("click", function () { go(idx + 1); });
    slides.forEach(function (s) {
      var media = s.querySelector(".media");
      if (media) media.addEventListener("click", function () { openLightbox(s); });
    });
    go(0);
  });

  function openLightbox(slide) {
    if (!lightbox) return;
    var img = slide.querySelector("img");
    var cap = slide.querySelector(".slide-cap");
    var lbImg = lightbox.querySelector("img");
    var lbCap = lightbox.querySelector(".lb-cap");
    if (img) { lbImg.src = img.src; lbImg.alt = img.alt || ""; }
    if (lbCap) lbCap.textContent = cap ? cap.textContent : (img ? img.alt : "");
    lightbox.classList.add("open");
    document.body.style.overflow = "hidden";
  }
  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove("open");
    document.body.style.overflow = "";
  }
  if (lightbox) {
    lightbox.addEventListener("click", function (e) { if (e.target !== lightbox.querySelector("img")) closeLightbox(); });
    var lbClose = lightbox.querySelector(".lb-close");
    if (lbClose) lbClose.addEventListener("click", closeLightbox);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeLightbox(); });
  }

  /* ---------- Formulir: newsletter & Whisper (tersambung ke Supabase) ----------
     Kunci publishable di bawah ini memang dirancang untuk tampil di situs
     publik; perlindungan data diatur oleh Row Level Security di Supabase:
     pengunjung hanya bisa MENGIRIM (insert), tidak bisa membaca kiriman
     orang lain. Whisper tidak mengirim kolom identitas apa pun. */
  var SUPABASE_URL = "https://dzvqozhxgshnogcxlyrp.supabase.co";
  var SUPABASE_KEY = "sb_publishable_WVvKHifKAt2KsYXwL-DWWg_NKPX3mcO";

  function showNotice(form, text) {
    var notice = form.querySelector(".form-notice");
    if (!notice) return;
    notice.textContent = text;
    notice.classList.add("show");
    notice.setAttribute("tabindex", "-1");
    notice.focus({ preventScroll: false });
  }

  function postToSupabase(table, payload) {
    return fetch(SUPABASE_URL + "/rest/v1/" + table, {
      method: "POST",
      headers: {
        "apikey": SUPABASE_KEY,
        "Authorization": "Bearer " + SUPABASE_KEY,
        "Content-Type": "application/json",
        "Prefer": "return=minimal"
      },
      body: JSON.stringify(payload)
    });
  }

  var whisperForm = document.getElementById("whisper-form");
  if (whisperForm) {
    whisperForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var kategori = whisperForm.querySelector('[name="kategori"]').value;
      var selKategori = whisperForm.querySelector('[name="kategori"]');
      var kategoriLabel = selKategori.options[selKategori.selectedIndex] ? selKategori.options[selKategori.selectedIndex].text : kategori;
      var isi = whisperForm.querySelector('[name="isi"]').value.trim();
      var kontak = whisperForm.querySelector('[name="kontak"]').value.trim();
      if (!kategori || !isi) {
        showNotice(whisperForm, "Mohon pilih kategori dan tuliskan isi informasi Anda terlebih dahulu.");
        return;
      }
      var fileInput = whisperForm.querySelector('[name="bukti"]');
      var berkas = fileInput && fileInput.files && fileInput.files.length ? fileInput.files[0] : null;
      if (berkas && berkas.size > 10 * 1024 * 1024) {
        showNotice(whisperForm, "Ukuran berkas melebihi batas 10 MB. Kecilkan atau bagi berkas Anda, lalu coba lagi.");
        return;
      }
      var btn = whisperForm.querySelector('button[type="submit"]');
      btn.disabled = true;

      function kirimBisikan(pathBukti) {
        postToSupabase("tips", {
          category: kategori,
          message: isi,
          contact: kontak ? kontak : null,
          attachment: pathBukti ? pathBukti : null
        }).then(function (res) {
          if (res.ok) {
            /* Notifikasi email instan ke redaksi (jalur terpisah — kegagalannya
               tidak pernah mengganggu kiriman utama yang sudah tersimpan). */
            fetch("https://formsubmit.co/ajax/ff2507b0be7e3291c6091bcacd8aad10", {
              method: "POST",
              headers: { "Content-Type": "application/json", "Accept": "application/json" },
              body: JSON.stringify({
                "name": "Whisper Undressed",
                "_subject": "Bisikan Baru Masuk — Whisper Undressed",
                "_template": "table",
                "_captcha": "false",
                "Kategori": kategoriLabel,
                "Waktu": new Date().toLocaleString("id-ID", { timeZone: "Asia/Jakarta" }) + " WIB",
                "Isi Bisikan": isi,
                "Kontak Balik": kontak ? kontak : "(tidak diisi)",
                "Berkas Bukti": pathBukti ? ("Ada — tersimpan di brankas Supabase: " + pathBukti) : "(tidak ada)"
              })
            }).catch(function () { /* abaikan: bisikan utama sudah aman tersimpan */ });
            whisperForm.reset();
            showNotice(whisperForm, pathBukti
              ? "Bisikan dan berkas bukti Anda sudah diterima redaksi dan tersimpan dengan aman — tanpa nama, tanpa jejak identitas. Terima kasih atas keberanian Anda."
              : "Bisikan Anda sudah diterima redaksi dan tersimpan dengan aman — tanpa nama, tanpa jejak identitas. Terima kasih atas keberanian Anda.");
          } else {
            showNotice(whisperForm, "Maaf, kiriman belum berhasil terkirim. Periksa koneksi Anda dan coba lagi sebentar lagi.");
          }
        }).catch(function () {
          showNotice(whisperForm, "Maaf, kiriman belum berhasil terkirim. Periksa koneksi Anda dan coba lagi sebentar lagi.");
        }).finally(function () {
          btn.disabled = false;
        });
      }

      if (berkas) {
        var ext = (berkas.name.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g, "");
        if (!ext) ext = "bin";
        var pathBukti = "bukti/" + Date.now() + "-" + Math.random().toString(36).slice(2, 10) + "." + ext;
        fetch(SUPABASE_URL + "/storage/v1/object/whisper-evidence/" + pathBukti, {
          method: "POST",
          headers: {
            "apikey": SUPABASE_KEY,
            "Authorization": "Bearer " + SUPABASE_KEY,
            "Content-Type": berkas.type || "application/octet-stream",
            "x-upsert": "false"
          },
          body: berkas
        }).then(function (res) {
          if (res.ok) {
            kirimBisikan(pathBukti);
          } else {
            btn.disabled = false;
            showNotice(whisperForm, "Berkas bukti gagal terunggah. Periksa koneksi Anda dan coba lagi — atau kirim bisikan tanpa berkas terlebih dahulu.");
          }
        }).catch(function () {
          btn.disabled = false;
          showNotice(whisperForm, "Berkas bukti gagal terunggah. Periksa koneksi Anda dan coba lagi — atau kirim bisikan tanpa berkas terlebih dahulu.");
        });
      } else {
        kirimBisikan(null);
      }
    });
  }

  /* Token CSRF newsletter: token acak per sesi dibuat saat halaman dimuat,
     disimpan di sessionStorage, dan wajib cocok saat formulir dikirim;
     token dirotasi sesudah setiap pengiriman. Situs statis tidak punya
     server untuk menerbitkan token, jadi ini pengaman sisi klien terhadap
     pengiriman formulir lintas situs yang tidak membawa token sesi ini. */
  function buatTokenCsrf() {
    var bytes = new Uint8Array(32);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(bytes);
    } else {
      for (var i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    return Array.prototype.map.call(bytes, function (b) {
      return ("0" + b.toString(16)).slice(-2);
    }).join("");
  }
  function pasangTokenCsrf(form) {
    var token = buatTokenCsrf();
    try { sessionStorage.setItem("undressed_csrf", token); } catch (err) {}
    var field = form.querySelector('[name="_csrf"]');
    if (field) field.value = token;
    return token;
  }
  function tokenCsrfValid(form) {
    var field = form.querySelector('[name="_csrf"]');
    var tersimpan = null;
    try { tersimpan = sessionStorage.getItem("undressed_csrf"); } catch (err) {}
    return !!(field && tersimpan && field.value && field.value === tersimpan);
  }

  var newsletterForm = document.querySelector(".js-newsletter");
  if (newsletterForm) {
    pasangTokenCsrf(newsletterForm);
    newsletterForm.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!tokenCsrfValid(newsletterForm)) {
        pasangTokenCsrf(newsletterForm);
        showNotice(newsletterForm, "Sesi formulir kedaluwarsa. Silakan kirim ulang sekali lagi.");
        return;
      }
      var email = newsletterForm.querySelector('[name="email"]').value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showNotice(newsletterForm, "Mohon masukkan alamat email yang valid.");
        return;
      }
      var btn = newsletterForm.querySelector('button[type="submit"]');
      btn.disabled = true;
      postToSupabase("subscribers", { email: email }).then(function (res) {
        if (res.ok) {
          newsletterForm.reset();
          showNotice(newsletterForm, "Terima kasih — Anda sudah terdaftar. Surat dari Redaksi edisi perdana akan meluncur ke email Anda.");
        } else if (res.status === 409) {
          showNotice(newsletterForm, "Alamat email ini sudah terdaftar sebelumnya. Anda sudah masuk daftar penerima Surat dari Redaksi.");
        } else {
          showNotice(newsletterForm, "Maaf, pendaftaran belum berhasil. Silakan coba lagi sebentar lagi.");
        }
      }).catch(function () {
        showNotice(newsletterForm, "Maaf, pendaftaran belum berhasil. Silakan coba lagi sebentar lagi.");
      }).finally(function () {
        btn.disabled = false;
        pasangTokenCsrf(newsletterForm);
      });
    });
  }
})();
