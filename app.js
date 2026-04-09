const USERNAME = 'Otherside410';
const API_URL = `https://api.github.com/users/${USERNAME}/repos?sort=updated&per_page=50`;

// Repos à exclure (le site vitrine lui-même, forks sans intérêt, etc.)
const EXCLUDE = [`${USERNAME}.github.io`];

const LANG_COLORS = {
    JavaScript: '#f7df1e',
    TypeScript: '#3178c6',
    Python:     '#3572A5',
    Rust:       '#dea584',
    Go:         '#00ADD8',
    CSS:        '#563d7c',
    HTML:       '#e34c26',
    Shell:      '#89e051',
    C:          '#555555',
    'C++':      '#f34b7d',
};

async function loadProjects() {
    const statusEl  = document.getElementById('status');
    const gridEl    = document.getElementById('projects-grid');

    try {
        const res = await fetch(API_URL);

        if (!res.ok) throw new Error(`GitHub API: ${res.status}`);

        const repos = await res.json();

        const filtered = repos.filter(r =>
            !r.fork &&
            !EXCLUDE.includes(r.name) &&
            !r.archived
        );

        if (filtered.length === 0) {
            statusEl.textContent = '// Aucun projet public trouvé.';
            return;
        }

        statusEl.remove();

        filtered.forEach(repo => {
            const card = document.createElement('a');
            card.className = 'project-card';
            card.href = repo.html_url;
            card.target = '_blank';
            card.rel = 'noopener noreferrer';

            const langColor = LANG_COLORS[repo.language] || '#7aa2f7';

            card.innerHTML = `
                <div class="project-name">${repo.name}</div>
                ${repo.description
                    ? `<div class="project-desc">${repo.description}</div>`
                    : '<div class="project-desc muted">// no description</div>'
                }
                <div class="project-meta">
                    ${repo.language
                        ? `<span class="project-lang" style="--lang-color:${langColor}">${repo.language}</span>`
                        : ''
                    }
                    ${repo.stargazers_count > 0
                        ? `<span class="project-stars">${repo.stargazers_count}</span>`
                        : ''
                    }
                    <span>${timeAgo(repo.updated_at)}</span>
                </div>
            `;

            gridEl.appendChild(card);
        });

    } catch (err) {
        statusEl.textContent = `// Erreur : ${err.message}`;
        statusEl.classList.add('error');
    }
}

function timeAgo(dateStr) {
    const diff = Date.now() - new Date(dateStr).getTime();
    const days = Math.floor(diff / 86400000);
    if (days === 0) return 'aujourd\'hui';
    if (days === 1) return 'hier';
    if (days < 30)  return `il y a ${days}j`;
    const months = Math.floor(days / 30);
    if (months < 12) return `il y a ${months}mois`;
    return `il y a ${Math.floor(months / 12)}an`;
}

loadProjects();
