function initAppPromo() {
  var wrapper = document.querySelector('[data-app-promo]');
  if (!wrapper) return;
  var cookieName = 'pl_app_promo_hidden';
  if (wrapper.querySelector('.pl-app-promo__close') && document.cookie.split(';').some(function (cookie) {
    return cookie.trim().indexOf(cookieName + '=1') === 0;
  })) {
    wrapper.remove();
    return;
  }
  var promo = wrapper.querySelector('.pl-app-promo');
  if (!promo || promo.dataset.initialized === 'true') return;
  var closeButton = wrapper.querySelector('.pl-app-promo__close');
  if (closeButton) closeButton.addEventListener('click', function (event) {
    event.preventDefault();
    event.stopPropagation();
    document.cookie = cookieName + '=1;path=/;max-age=31536000;samesite=Lax';
    wrapper.remove();
  });
  var shots = Array.from(promo.querySelectorAll('.pl-app-promo__shots img'));
  if (shots.length < 2) return;
  promo.dataset.initialized = 'true';
  shots.sort(function () { return Math.random() - 0.5; }).forEach(function (shot) {
    promo.querySelector('.pl-app-promo__shots').appendChild(shot);
  });

  var current = 0;
  shots.forEach(function (shot, index) {
    shot.classList.toggle('is-active', index === 0);
  });
  window.setInterval(function () {
    if (document.hidden) return;
    shots[current].classList.remove('is-active');
    current = (current + 1) % shots.length;
    shots[current].classList.add('is-active');
  }, 4200);
}

window.initAppPromo = initAppPromo;

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAppPromo, { once: true });
} else {
  initAppPromo();
}
