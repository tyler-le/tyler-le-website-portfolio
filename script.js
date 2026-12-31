// Preserve links to individual roles from previous versions of the portfolio.
function revealRole() {
  const target = document.getElementById(location.hash.slice(1));
  const role = target?.closest('details');
  if (role) selectRole(role);
}
const roles = document.querySelectorAll('#experience details');
function selectRole(selected) {
  for (const role of roles) role.open = role === selected;
}
for (const role of roles) {
  role.querySelector('summary').addEventListener('click', event => {
    event.preventDefault();
    if (role.open) {
      role.open = false;
    } else {
      selectRole(role);
    }
  });
}
window.addEventListener('hashchange', revealRole);
revealRole();

const capture = document.querySelector('.capture');
const screens = document.querySelectorAll('.previews a');
for (const link of screens) {
  link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    for (const screen of screens) screen.removeAttribute('aria-current');
    link.setAttribute('aria-current', 'true');
    capture.href = link.href;
    const image = capture.querySelector('img');
    image.src = link.href;
    image.alt = 'Open full Clarity ' + link.textContent.toLowerCase() + ' screenshot';
  });
}

const sky = document.querySelector('.sky');
for (let i = 0; i < 56; i++) {
  const star = document.createElement('i');
  const size = Math.random() * 1.6 + .6;
  star.style.width = star.style.height = size + 'px';
  star.style.top = Math.random() * 100 + '%';
  star.style.left = Math.random() * 100 + '%';
  star.style.animationDelay = -Math.random() * 8 + 's';
  sky.append(star);
}

const motion = matchMedia('(prefers-reduced-motion: no-preference)');
const intro = document.querySelector('.intro');
const bay = document.querySelector('.bay');
const portrait = document.querySelector('.portrait');
let frame = 0;
function moveScene() {
  frame = 0;
  const offset = motion.matches ? Math.min(scrollY, intro.offsetHeight) : 0;
  sky.style.translate = '0 ' + offset * .3 + 'px';
  bay.style.translate = '0 ' + offset * .18 + 'px';
  portrait.style.translate = '0 ' + offset * .06 + 'px';
}
function queueScene() {
  if (!frame) frame = requestAnimationFrame(moveScene);
}
motion.addEventListener('change', queueScene);
window.addEventListener('scroll', queueScene, { passive: true });
