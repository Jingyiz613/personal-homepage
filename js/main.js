const navToggle = document.getElementById('navToggle');
const navLinks = document.getElementById('navLinks');
function closeMenu() {
  navLinks.classList.remove('open');
  navToggle.setAttribute('aria-expanded', 'false');
  navToggle.setAttribute('aria-label', '打开菜单');
}
navToggle.addEventListener('click', () => {
  const open = navLinks.classList.toggle('open');
  navToggle.setAttribute('aria-expanded', String(open));
  navToggle.setAttribute('aria-label', open ? '关闭菜单' : '打开菜单');
});
navLinks.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });

const sectionLinks = [...navLinks.querySelectorAll('a[href^="#"]')];
if ('IntersectionObserver' in window) {
  const sectionObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      sectionLinks.forEach(link => {
        if (link.getAttribute('href') === `#${entry.target.id}`) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    });
  }, { rootMargin: '-24% 0px -64% 0px' });
  sectionLinks.forEach(link => {
    const section = document.querySelector(link.getAttribute('href'));
    if (section) sectionObserver.observe(section);
  });
}

const greeting = document.getElementById('timeGreeting');
function updateGreeting() {
  const hour = new Date().getHours(); // Browser local time, not the owner's live activity.
  greeting.textContent = hour < 6 ? '夜深了，欢迎来这里坐一会儿 ✦'
    : hour < 12 ? '早呀，工作室迎来新的一天 ✦'
    : hour < 18 ? '下午好，来看看最近的灵感吧 ✦'
    : '晚上好，工作室的灯亮着呢 ✦';
}
updateGreeting();
setInterval(updateGreeting, 60 * 1000);

const lamp = document.getElementById('lampToggle');
const scene = document.getElementById('studioScene');
const hero = document.getElementById('home');
const mobileLampStage = document.getElementById('mobileLampStage');
const lampFeedback = document.getElementById('lampFeedback');
let lampFeedbackTimer;

// Mobile gets a dedicated shelf so the lamp never collides with copy or floats over the room.
const narrowHero = window.matchMedia('(max-width: 720px)');
function positionMobileLamp() {
  if (narrowHero.matches) {
    if (lamp.parentElement !== mobileLampStage) mobileLampStage.append(lamp, lampFeedback);
    mobileLampStage.setAttribute('aria-hidden', 'false');
    return;
  }
  if (lamp.parentElement !== scene) scene.append(lamp, lampFeedback);
  mobileLampStage.setAttribute('aria-hidden', 'true');
}
positionMobileLamp();
let lampResizeFrame = 0;
window.addEventListener('resize', () => {
  if (lampResizeFrame) cancelAnimationFrame(lampResizeFrame);
  lampResizeFrame = requestAnimationFrame(() => {
    positionMobileLamp();
    lampResizeFrame = 0;
  });
}, { passive: true });
narrowHero.addEventListener('change', positionMobileLamp);
lamp.addEventListener('click', () => {
  const off = scene.classList.toggle('lamp-off');
  hero.classList.toggle('lamp-off', off);
  lamp.classList.toggle('lamp-off', off);
  lamp.setAttribute('aria-pressed', String(!off));
  lamp.setAttribute('aria-label', off ? '打开台灯' : '关闭台灯');
  lamp.querySelector('.lamp-button-text span').textContent = off ? '点亮台灯' : '按下开关';
  lampFeedback.textContent = off ? '灯先休息一下，星星还在 ✧' : '好啦，继续待一会儿吧 ✦';
  lampFeedback.classList.add('is-visible');
  clearTimeout(lampFeedbackTimer);
  lampFeedbackTimer = setTimeout(() => lampFeedback.classList.remove('is-visible'), 2200);
});
document.getElementById('year').textContent = new Date().getFullYear();

document.querySelectorAll('.course-card').forEach(card => {
  const button = card.querySelector('.course-flip');
  const front = card.querySelector('.course-front');
  const back = card.querySelector('.course-back');
  const courseName = card.querySelector('.course-title').textContent.replace(/\s+/g, ' ').trim();
  let hovered = false;
  let manuallyFlipped = false;
  const supportsHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  function updateFlip() {
    const flipped = hovered || manuallyFlipped;
    card.classList.toggle('is-flipped', flipped);
    button.setAttribute('aria-pressed', String(flipped));
    button.setAttribute('aria-label', `${flipped ? '合上' : '翻开'}${courseName}的课程笔记`);
    front.setAttribute('aria-hidden', String(flipped));
    back.setAttribute('aria-hidden', String(!flipped));
  }
  card.addEventListener('pointerenter', event => {
    if (!supportsHover || event.pointerType !== 'mouse') return;
    manuallyFlipped = false;
    hovered = true;
    updateFlip();
  });
  card.addEventListener('pointerleave', event => {
    if (!supportsHover || event.pointerType !== 'mouse') return;
    hovered = false;
    updateFlip();
  });
  button.addEventListener('click', event => {
    // Fine pointers use hover; touch and keyboard activation toggle persistently.
    if (supportsHover && event.pointerType !== 'touch' && event.pointerType !== 'pen' && event.detail > 0) return;
    manuallyFlipped = !manuallyFlipped;
    updateFlip();
  });
});

// Floating timeline cards: a small pointer tilt and warm light that follows the cursor.
const canFloatTimeline = window.matchMedia('(hover: hover) and (pointer: fine)').matches
  && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (canFloatTimeline) {
  document.querySelectorAll('.timeline-card').forEach(card => {
    let frame = 0;
    card.addEventListener('pointerenter', () => card.classList.add('is-floating'));
    card.addEventListener('pointermove', event => {
      if (frame) cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const rect = card.getBoundingClientRect();
        const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
        const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
        card.style.setProperty('--ry', `${(x - .5) * 13}deg`);
        card.style.setProperty('--rx', `${(.5 - y) * 11}deg`);
        card.style.setProperty('--glow-x', `${x * 100}%`);
        card.style.setProperty('--glow-y', `${y * 100}%`);
        frame = 0;
      });
    });
    card.addEventListener('pointerleave', () => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      card.classList.remove('is-floating');
      card.style.setProperty('--rx', '0deg');
      card.style.setProperty('--ry', '0deg');
      card.style.setProperty('--glow-x', '50%');
      card.style.setProperty('--glow-y', '50%');
    });
  });
}

// Touch alternative: press for a softer tilt, release or scroll to settle the card.
if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.querySelectorAll('.timeline-card').forEach(card => {
    let touchActive = false;
    function resetTouchCard() {
      touchActive = false;
      card.classList.remove('is-touching');
      card.style.setProperty('--rx', '0deg');
      card.style.setProperty('--ry', '0deg');
      card.style.setProperty('--glow-x', '50%');
      card.style.setProperty('--glow-y', '50%');
    }
    card.addEventListener('pointerdown', event => {
      if (event.pointerType !== 'touch') return;
      touchActive = true;
      const rect = card.getBoundingClientRect();
      const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
      const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
      card.classList.add('is-touching');
      card.style.setProperty('--ry', `${(x - .5) * 7}deg`);
      card.style.setProperty('--rx', `${(.5 - y) * 6}deg`);
      card.style.setProperty('--glow-x', `${x * 100}%`);
      card.style.setProperty('--glow-y', `${y * 100}%`);
    }, { passive: true });
    card.addEventListener('pointermove', event => {
      if (!touchActive || event.pointerType !== 'touch') return;
      const rect = card.getBoundingClientRect();
      const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
      const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
      card.style.setProperty('--ry', `${(x - .5) * 7}deg`);
      card.style.setProperty('--rx', `${(.5 - y) * 6}deg`);
      card.style.setProperty('--glow-x', `${x * 100}%`);
      card.style.setProperty('--glow-y', `${y * 100}%`);
    }, { passive: true });
    card.addEventListener('pointerup', resetTouchCard);
    card.addEventListener('pointercancel', resetTouchCard);
    card.addEventListener('lostpointercapture', resetTouchCard);
  });
}

const revealEls = document.querySelectorAll('.card:not(.timeline-card), .timeline-item, .section-title');
if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  }), { threshold: .08 });
  revealEls.forEach(el => { el.classList.add('reveal'); observer.observe(el); });
}

const messages = document.getElementById('chatMessages');
const form = document.getElementById('chatForm');
const input = document.getElementById('chatInput');
const questions = ['你叫什么名字？', '你喜欢什么音乐？', '为什么喜欢方大同？', '你学什么专业？', '你喜欢羽毛球吗？'];
const chatHistory = [];
let lastQuestion = -1;
let waitingForReply = false;

function addMessage(text, sender) {
  const bubble = document.createElement('div');
  bubble.className = 'msg ' + (sender === 'user' ? 'msg-user' : 'msg-bot');
  bubble.textContent = text;
  messages.appendChild(bubble);
  messages.scrollTop = messages.scrollHeight;
  return bubble;
}
async function sendQuestion(question) {
  const clean = question.trim();
  if (!clean || clean.length > 500 || waitingForReply) return;

  waitingForReply = true;
  const buttons = document.querySelectorAll('#chatForm button, #chatSuggestions button');
  buttons.forEach(button => { button.disabled = true; });
  addMessage(clean, 'user');
  const typing = addMessage('正在输入', 'bot');
  typing.classList.add('msg-typing');

  try {
    const { url, publishableKey } = window.SUPABASE_CONFIG;
    const response = await fetch(url + '/functions/v1/digital-twin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: publishableKey },
      body: JSON.stringify({ question: clean, history: chatHistory }),
      signal: AbortSignal.timeout(25000)
    });
    if (!response.ok) throw new Error('Chat request failed');
    const { reply } = await response.json();
    if (typeof reply !== 'string' || !reply.trim()) throw new Error('Missing reply');
    chatHistory.push({ question: clean, reply });
    if (chatHistory.length > 4) chatHistory.shift();
    addMessage(reply, 'bot');
  } catch {
    addMessage('小景怡暂时连不上，等一会儿再试试吧。', 'bot');
  } finally {
    typing.remove();
    waitingForReply = false;
    buttons.forEach(button => { button.disabled = false; });
  }
}
form.addEventListener('submit', e => {
  e.preventDefault();
  if (waitingForReply) return;
  sendQuestion(input.value);
  input.value = '';
});
document.querySelectorAll('#chatSuggestions .suggestion:not(.surprise)').forEach(button => {
  button.addEventListener('click', () => sendQuestion(button.textContent));
});
document.getElementById('surpriseQuestion').addEventListener('click', () => {
  if (lastQuestion < 0) {
    lastQuestion = Math.floor(Math.random() * questions.length);
  } else {
    const offset = 1 + Math.floor(Math.random() * (questions.length - 1));
    lastQuestion = (lastQuestion + offset) % questions.length;
  }
  sendQuestion(questions[lastQuestion]);
});
addMessage('你好呀！我是张景怡的数字分身。这里有关于她的小小问答，也可以点「随机问我」找个话题 ✦', 'bot');
