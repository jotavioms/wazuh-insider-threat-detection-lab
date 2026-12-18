const demo = document.querySelector('#demonstracao video');

document.querySelectorAll('[data-video-time]').forEach(link => {
  link.addEventListener('click', () => {
    const seconds = Number(link.dataset.videoTime);
    if (!demo || !Number.isFinite(seconds) || seconds < 0) return;

    demo.currentTime = seconds;
    demo.play().catch(() => demo.focus());
  });
});

const navigation = [...document.querySelectorAll('nav a[href^="#"]')]
  .map(link => ({ link, section: document.getElementById(link.hash.slice(1)) }))
  .filter(item => item.section);

let activeLink;

function showSection() {
  const marker = window.innerHeight * 0.35;
  let current = navigation[0]?.link;

  for (const { link, section } of navigation) {
    if (section.getBoundingClientRect().top > marker) break;
    current = link;
  }

  if (current === activeLink) return;

  activeLink?.removeAttribute('aria-current');
  current.setAttribute('aria-current', 'location');
  activeLink = current;
}

window.addEventListener('scroll', showSection, { passive: true });
window.addEventListener('resize', showSection);
window.addEventListener('load', showSection);
showSection();
