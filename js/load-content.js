// ===== LOAD-CONTENT.JS — Dynamic content loader & translation manager =====

let siteData = null;
let currentLang = localStorage.getItem('selectedLang') || 'fr';

// Detect the current page type
function getCurrentPageKey() {
  const path = window.location.pathname.toLowerCase();
  if (path.includes('accueil')) return 'accueil';
  if (path.includes('propos')) return 'apropos';
  if (path.includes('service')) return 'services';
  if (path.includes('blog')) return 'blog';
  if (path.includes('contact')) return 'contact';
  return 'accueil';
}

// Main initialisation function
async function initContent() {
  try {
    const response = await fetch('../data/content.json');
    siteData = await response.json();
    
    // Bind click events to language switcher buttons
    bindLangButtons();
    
    // Render and translate
    applyTranslations();
    renderDynamicElements();
    
  } catch (error) {
    console.error("Error loading dynamic content:", error);
  }
}

// Bind language switcher buttons
function bindLangButtons() {
  document.querySelectorAll('.lang-switcher button').forEach(btn => {
    btn.onclick = (e) => {
      const lang = e.target.getAttribute('data-lang') || e.target.innerText.toLowerCase();
      switchLanguage(lang.trim().toLowerCase());
    };
  });
}

// Switch selected language
function switchLanguage(lang) {
  currentLang = lang;
  localStorage.setItem('selectedLang', lang);
  
  // Update class active on buttons
  document.querySelectorAll('.lang-switcher button').forEach(btn => {
    const btnLang = (btn.getAttribute('data-lang') || btn.innerText).toLowerCase().trim();
    btn.classList.toggle('active', btnLang === lang);
  });
  
  // Re-apply translations and re-render dynamic items
  applyTranslations();
  renderDynamicElements();
}

// Apply text translations to all tagged HTML elements
function applyTranslations() {
  if (!siteData) return;
  
  const langData = siteData[currentLang] || siteData['fr'];
  const pageKey = getCurrentPageKey();
  
  // 1. Process page-specific translations
  const pageTranslations = langData[pageKey] || {};
  
  // 2. Process global translations (common keys like footer and nav)
  // We merge global keys and contact info for footer display
  const globalTranslations = {
    ...langData, // includes nav-home, nav-about, etc., directly at root of langData
    'address': langData.contact?.address || langData.address,
    'footer-about': langData['footer-about'] || langData.footer?.about,
    'footer-services': langData['footer-services'] || langData.footer?.services,
    'footer-contact': langData['footer-contact'] || langData.footer?.contact,
    'footer-links': langData['footer-links'] || langData.footer?.links
  };
  
  // 3. Translate all elements with [data-key]
  document.querySelectorAll('[data-key]').forEach(el => {
    const key = el.getAttribute('data-key');
    
    // Lookup value: first in page-specific, then in details, then in global translations
    let textVal = pageTranslations[key] || 
                  (langData.services_details && langData.services_details[key]) || 
                  (langData.contact && langData.contact[key]) ||
                  globalTranslations[key];
                  
    if (textVal !== undefined) {
      if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') {
        el.placeholder = textVal;
      } else {
        el.innerHTML = textVal;
      }
    }
  });

  // 4. Translate placeholders with [data-key-placeholder]
  document.querySelectorAll('[data-key-placeholder]').forEach(el => {
    const key = el.getAttribute('data-key-placeholder');
    let placeholderVal = pageTranslations[key] || globalTranslations[key];
    if (placeholderVal !== undefined) {
      el.placeholder = placeholderVal;
    }
  });
  
  // 5. Select options
  document.querySelectorAll('select option').forEach(opt => {
    const key = opt.getAttribute('data-key');
    let optionText = pageTranslations[key] || globalTranslations[key];
    if (optionText !== undefined) {
      opt.textContent = optionText;
    }
  });

  // 6. Set document lang and text direction
  document.documentElement.lang = currentLang;
  if (currentLang === 'ar') {
    document.body.style.direction = 'rtl';
    document.body.style.textAlign = 'right';
  } else {
    document.body.style.direction = 'ltr';
    document.body.style.textAlign = 'left';
  }
}

// Render list and grid items dynamically
function renderDynamicElements() {
  if (!siteData) return;
  const langData = siteData[currentLang] || siteData['fr'];
  const pageKey = getCurrentPageKey();
  
  // A. HOMEPAGE DYNAMICS
  if (pageKey === 'accueil') {
    // 1. Partners
    const partnersGrid = document.querySelector('.partners-grid');
    const partners = langData.partners?.items || [];
    if (partnersGrid && partners.length > 0) {
      partnersGrid.innerHTML = partners.map(partner => `
        <div class="partner-item">
          <img src="../${partner.logo}" alt="${partner.name}">
        </div>
      `).join('');
    }
    
    // 2. Services cards (domaine d'expertises)
    const servicesGrid = document.querySelector('.services-grid');
    const services = langData.services?.items || [];
    if (servicesGrid && services.length > 0) {
      servicesGrid.innerHTML = services.slice(0, 4).map(service => `
        <div class="service-card">
          <i class="fas ${service.icon || 'fa-cog'}"></i>
          <h3>${service.title}</h3>
          <p>${service.desc}</p>
          <a href="${service.link}" class="service-link">${currentLang === 'fr' ? 'En savoir plus →' : currentLang === 'en' ? 'Learn more →' : 'اعرف المزيد →'}</a>
        </div>
      `).join('');
    }
    
    // 3. YouTube video embed URL
    const iframe = document.querySelector('.video-wrapper iframe');
    const videoUrl = langData.accueil?.['video-url'];
    if (iframe && videoUrl) {
      iframe.src = videoUrl;
    }
  }
  
  // B. ABOUT PAGE DYNAMICS
  if (pageKey === 'apropos') {
    // 1. Timeline (Notre Historique)
    const timeline = document.querySelector('.timeline');
    const history = langData.apropos?.history || [];
    if (timeline && history.length > 0) {
      timeline.innerHTML = history.map(item => `
        <div class="timeline-item">
          <div class="timeline-content">
            <div class="timeline-year">${item.year}</div>
            <h3>${item.title}</h3>
            <p>${item.sub ? `<strong>${item.sub}</strong>` : ''}</p>
            <p class="sub-desc" style="white-space: pre-line;">${item.desc}</p>
          </div>
          <div class="timeline-dot"></div>
        </div>
      `).join('');
    }
    
    // 2. Need processing cycle (5 steps)
    const cycleGrid = document.querySelector('.cycle-grid');
    const cycle = langData.apropos?.cycle || [];
    if (cycleGrid && cycle.length > 0) {
      // Step icons map
      const icons = [
        'fa-ear-listen',
        'fa-search',
        'fa-check-circle',
        'fa-play',
        'fa-arrow-up'
      ];
      
      cycleGrid.innerHTML = cycle.map((step, index) => {
        const isLast = (index === 4);
        const style = isLast ? 'style="grid-column: 1 / -1; max-width: 600px; margin: 0 auto;"' : '';
        return `
          <div class="cycle-step" ${style}>
            <div class="step-number">${index + 1}</div>
            <div class="step-content">
              <h4>${step.title}</h4>
              <p>${step.desc}</p>
            </div>
            <div class="step-icon"><i class="fas ${icons[index] || 'fa-cog'}"></i></div>
          </div>
        `;
      }).join('');
    }
    
    // 3. Mission bullet points list
    const mission1 = langData.apropos?.mission1 || {};
    const mission2 = langData.apropos?.mission2 || {};
    const m1List = document.querySelector('.mission-card:nth-child(1) ul');
    const m2List = document.querySelector('.mission-card:nth-child(2) ul');
    
    if (m1List && mission1.bullets) {
      m1List.innerHTML = mission1.bullets.map(b => `<li><i class="fas fa-check-circle"></i> <span>${b}</span></li>`).join('');
    }
    if (m2List && mission2.bullets) {
      m2List.innerHTML = mission2.bullets.map(b => `<li><i class="fas fa-check-circle"></i> <span>${b}</span></li>`).join('');
    }
  }

  // C. BLOG PAGE DYNAMICS
  if (pageKey === 'blog') {
    const blogGrid = document.getElementById('blogGrid');
    const articles = langData.blog?.articles || [];
    
    // Exposed globally so modal overlay click handlers can find articles
    window.blogArticles = articles;
    
    if (blogGrid && articles.length > 0) {
      // Re-run filter matching
      const currentFilter = document.querySelector('.blog-filters button.active')?.dataset.filter || 'all';
      const filtered = currentFilter === 'all' ? articles : articles.filter(a => a.category === currentFilter);
      
      blogGrid.innerHTML = filtered.map(article => `
        <div class="blog-card" data-id="${article.id}">
          <img src="${article.image}" alt="${article.title}" loading="lazy">
          <div class="blog-card-content">
            <span class="blog-category ${article.category}">${article.category === 'nouveaute' ? (currentLang === 'fr' ? 'Nouveauté' : currentLang === 'en' ? 'News' : 'جديد') : (currentLang === 'fr' ? 'Conseil' : currentLang === 'en' ? 'Tip' : 'نصيحة')}</span>
            <h3>${article.title}</h3>
            <p>${article.excerpt}</p>
            <a href="#" class="read-more" data-id="${article.id}">${currentLang === 'fr' ? 'Lire la suite →' : currentLang === 'en' ? 'Read more →' : 'اقرأ المزيد →'}</a>
          </div>
        </div>
      `).join('');
      
      // Bind click handlers to cards
      document.querySelectorAll('.blog-card, .read-more').forEach(el => {
        el.addEventListener('click', function(e) {
          e.preventDefault();
          const id = this.dataset.id || this.closest('.blog-card')?.dataset.id;
          if (id && typeof window.openModal === 'function') {
            window.openModal(parseInt(id));
          }
        });
      });
    }
  }
}

// Initialise on load
document.addEventListener('DOMContentLoaded', initContent);
