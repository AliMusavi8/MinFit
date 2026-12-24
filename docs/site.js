const controls = document.querySelectorAll('.step button');
const screens = document.querySelectorAll('.phone img');
const demo = document.querySelector('.demo');

function showStep(index) {
  controls.forEach((button, i) => {
    const active = i === index;
    button.setAttribute('aria-expanded', String(active));
    button.setAttribute('aria-disabled', String(active));
    document.getElementById(button.getAttribute('aria-controls')).hidden = !active;
    screens[i].hidden = !active;
  });
  demo.dataset.step = index;
}

controls.forEach((button, i) => button.addEventListener('click', () => showStep(i)));
showStep(0);

const menu = document.querySelector('.menu');
const navigation = document.querySelector('#navigation');

function setMenu(open) {
  navigation.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
}

menu.addEventListener('click', () => setMenu(!navigation.classList.contains('open')));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && navigation.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
document.addEventListener('focusin', event => {
  if (!menu.contains(event.target) && !navigation.contains(event.target)) setMenu(false);
});
