const revealElements = document.querySelectorAll('.reveal');

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -32px' });
  revealElements.forEach((element) => observer.observe(element));
} else {
  revealElements.forEach((element) => element.classList.add('visible'));
}

const progress = document.querySelector('.scroll-progress');
let ticking = false;
const updateProgress = () => {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const ratio = max > 0 ? window.scrollY / max : 0;
  progress.style.transform = `scaleX(${Math.min(1, Math.max(0, ratio))})`;
  ticking = false;
};
window.addEventListener('scroll', () => {
  if (!ticking) {
    window.requestAnimationFrame(updateProgress);
    ticking = true;
  }
}, { passive: true });
updateProgress();

const questionForm = document.querySelector('#portfolio-question');
const questionInput = document.querySelector('#portfolio-question-input');
const questionButton = questionForm.querySelector('button');
const portfolioAnswer = document.querySelector('#portfolio-answer');
const portfolioSources = document.querySelector('#portfolio-sources');

questionButton.disabled = false;
questionForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (questionButton.disabled) return;

  const question = questionInput.value.trim();
  portfolioSources.replaceChildren();
  portfolioSources.hidden = true;
  if (!question) {
    portfolioAnswer.textContent = '질문을 입력해 주세요.';
    questionInput.focus();
    return;
  }

  questionButton.disabled = true;
  portfolioAnswer.textContent = '공개 포트폴리오를 검색하는 중입니다…';

  try {
    const response = await fetch('/api/portfolio/ask', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question }),
    });
    if (!response.ok) throw new Error('Portfolio request failed');

    const { answer, sources, mode } = await response.json();
    portfolioAnswer.textContent = mode === 'search' ? `관련 공개 자료\n\n${answer}` : answer;
    for (const { title, href } of sources) {
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.href = href;
      link.textContent = title;
      item.append(link);
      portfolioSources.append(item);
    }
    portfolioSources.hidden = sources.length === 0;
  } catch {
    portfolioAnswer.textContent = '답변을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.';
  } finally {
    questionButton.disabled = false;
  }
});
