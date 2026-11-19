// Mobile navigation
const menuToggle = document.getElementById('menuToggle');
const navLinks = document.getElementById('navLinks');
menuToggle.addEventListener('click', () => {
  const isOpen = navLinks.classList.toggle('open');
  menuToggle.setAttribute('aria-expanded', String(isOpen));
  menuToggle.setAttribute('aria-label', isOpen ? 'Close navigation' : 'Open navigation');
});
navLinks.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
  navLinks.classList.remove('open');
  menuToggle.setAttribute('aria-expanded', 'false');
}));

// Small typing effect for the hero role.
const roleElement = document.getElementById('typedRole');
const roles = ['code', 'AI & ML', 'creative ideas', 'technology'];
let roleIndex = 0, charIndex = 0, deleting = false;
function typeRole() {
  const word = roles[roleIndex];
  roleElement.textContent = word.slice(0, charIndex);
  if (!deleting && charIndex < word.length) charIndex++;
  else if (deleting && charIndex > 0) charIndex--;
  else if (!deleting) { deleting = true; setTimeout(typeRole, 1050); return; }
  else { deleting = false; roleIndex = (roleIndex + 1) % roles.length; }
  setTimeout(typeRole, deleting ? 55 : 95);
}
if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) typeRole();

// Reveal sections as they enter the viewport.
const revealObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach(element => revealObserver.observe(element));

// Scroll progress and footer year.
const progress = document.getElementById('scrollProgress');
window.addEventListener('scroll', () => {
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  progress.style.width = `${scrollable > 0 ? (window.scrollY / scrollable) * 100 : 0}%`;
}, { passive: true });
document.getElementById('year').textContent = new Date().getFullYear();

// Copy contact email after the placeholder is replaced.
const copyButton = document.getElementById('copyEmail');
const toast = document.getElementById('toast');
copyButton.addEventListener('click', async () => {
  const email = copyButton.dataset.email;
  if (email.includes('YOUR_EMAIL')) {
    toast.textContent = 'Add your email in index.html first.';
  } else {
    try {
      await navigator.clipboard.writeText(email);
      toast.textContent = 'Email address copied!';
    } catch {
      toast.textContent = `Email: ${email}`;
    }
  }
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2300);
});
