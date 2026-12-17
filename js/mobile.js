/* =========================================================
   LEVN edit — лёгкая версия для телефонов и планшетов (html.no-3d)
   Без библиотек и без обработчиков прокрутки: всё через IntersectionObserver
   и CSS-переходы. Прокрутка — родная, плавный переход к якорям — CSS scroll-behavior.
   ========================================================= */
(function () {
  'use strict';
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  // загрузка: черта мигает, пока страница и шрифты грузятся (но не дольше 3 секунд), потом улетает
  new Promise(function (resolve) {
    if (document.readyState === 'complete') resolve(); else addEventListener('load', resolve);
    setTimeout(resolve, 3000);
  }).then(function () { if (window.levnReveal) window.levnReveal(); });

  if (!('IntersectionObserver' in window)) {
    $$('.m-reveal').forEach(function (el) { el.classList.add('is-in'); });
    return;
  }

  // шапка: фон появляется, когда первый экран ушёл вверх
  var nav = $('.nav');
  var hero = $('#hero');
  if (nav && hero) {
    new IntersectionObserver(function (entries) {
      nav.classList.toggle('is-scrolled', !entries[0].isIntersecting);
      // фон чуть темнеет после первого экрана
      document.body.classList.toggle('is-scrolled', !entries[0].isIntersecting);
    }, { rootMargin: '-40% 0px 0px 0px' }).observe(hero);
  }

  // тёмная тема, пока блок «Работы» пересекает середину экрана
  var works = $('#works');
  if (works) {
    new IntersectionObserver(function (entries) {
      document.body.classList.toggle('is-dark', entries[0].isIntersecting);
    }, { rootMargin: '-50% 0px -50% 0px' }).observe(works);
  }

  // появление блоков — один раз, CSS-переходом (opacity/transform на видеокарте)
  var targets = $$('.title, .contact__title, .about__text, .about__facts > div, .cards > li, .services__list li, .contact__mail, .contact__links li');
  targets.forEach(function (el) { el.classList.add('m-reveal'); });
  var revealer = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-in');
      revealer.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  targets.forEach(function (el) { revealer.observe(el); });

  // заглушки ссылок работ не прыгают наверх
  $$('.contact__links a[href="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) { e.preventDefault(); });
  });

})();
