const LINKS_KEY = "logosdevLinks";

const elements = {
    dialog: document.getElementById("linkDialog"),
    form: document.getElementById("linkForm"),
    grid: document.getElementById("linksGrid"),
    categoryList: document.getElementById("categoryList"),
    categorySuggestions: document.getElementById("categorySuggestions"),
    topicSuggestions: document.getElementById("topicSuggestions"),
    topicFilter: document.getElementById("topicFilter"),
    searchInput: document.getElementById("searchInput"),
    allCount: document.getElementById("allCount"),
    currentCategory: document.getElementById("currentCategory"),
    dialogTitle: document.getElementById("dialogTitle"),
    dialogEyebrow: document.getElementById("dialogEyebrow"),
};

let links = loadLinks();
let activeCategory = "Todos";

function loadLinks() {
    try {
        const value = JSON.parse(localStorage.getItem(LINKS_KEY) || "[]");
        return Array.isArray(value) ? value : [];
    } catch {
        return [];
    }
}

function saveLinks() {
    localStorage.setItem(LINKS_KEY, JSON.stringify(links));
}

function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function normalizeUrl(value) {
    const trimmed = value.trim();
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    return `https://${trimmed}`;
}

function getDomain(value) {
    try {
        return new URL(normalizeUrl(value)).hostname.replace(/^www\./, "");
    } catch {
        return value;
    }
}

function uniqueSorted(values) {
    return [...new Set(values.map(value => value.trim()).filter(Boolean))]
        .sort((a, b) => a.localeCompare(b, "pt-BR"));
}

function openDialog(link) {
    elements.form.reset();
    document.getElementById("linkId").value = link?.id || "";
    document.getElementById("linkTitle").value = link?.title || "";
    document.getElementById("linkUrl").value = link?.url || "";
    document.getElementById("linkCategory").value = link?.category || "";
    document.getElementById("linkTopic").value = link?.topic || "";
    document.getElementById("linkNotes").value = link?.notes || "";
    elements.dialogTitle.textContent = link ? "Editar link" : "Adicionar link";
    elements.dialogEyebrow.textContent = link ? "EDITAR LINK" : "NOVO LINK";
    elements.dialog.showModal();
    document.getElementById("linkTitle").focus();
}

function closeDialog() {
    elements.dialog.close();
}

function deleteLink(id) {
    const link = links.find(item => item.id === id);
    if (!link || !confirm(`Excluir "${link.title}"?`)) return;
    links = links.filter(item => item.id !== id);
    saveLinks();
    render();
}

function renderFilters() {
    const categories = uniqueSorted(links.map(link => link.category));
    const topics = uniqueSorted(links.map(link => link.topic));

    elements.categoryList.innerHTML = categories.map(category => {
        const count = links.filter(link => link.category === category).length;
        return `
            <button class="category-item ${activeCategory === category ? "active" : ""}" type="button" data-category="${escapeHtml(category)}">
                <span>${escapeHtml(category)}</span>
                <strong>${count}</strong>
            </button>
        `;
    }).join("");

    elements.categorySuggestions.innerHTML = categories
        .map(category => `<option value="${escapeHtml(category)}"></option>`).join("");
    elements.topicSuggestions.innerHTML = topics
        .map(topic => `<option value="${escapeHtml(topic)}"></option>`).join("");

    const selectedTopic = elements.topicFilter.value;
    elements.topicFilter.innerHTML = `<option value="">Todos os tópicos</option>` + topics
        .map(topic => `<option value="${escapeHtml(topic)}">${escapeHtml(topic)}</option>`).join("");
    if (topics.includes(selectedTopic)) elements.topicFilter.value = selectedTopic;

    elements.allCount.textContent = links.length;
}

function render() {
    renderFilters();

    document.querySelectorAll("[data-category]").forEach(button => {
        button.classList.toggle("active", button.dataset.category === activeCategory);
    });

    elements.currentCategory.textContent =
        activeCategory === "Todos" ? "TODOS OS LINKS" : activeCategory.toUpperCase();

    const query = elements.searchInput.value.trim().toLocaleLowerCase("pt-BR");
    const topic = elements.topicFilter.value;
    const filtered = links.filter(link => {
        const matchesCategory =
            activeCategory === "Todos" || link.category === activeCategory;
        const matchesTopic = !topic || link.topic === topic;
        const searchable = `${link.title} ${link.category} ${link.topic} ${link.notes} ${link.url}`
            .toLocaleLowerCase("pt-BR");
        return matchesCategory && matchesTopic && (!query || searchable.includes(query));
    });

    if (!filtered.length) {
        const hasLinks = links.length > 0;
        elements.grid.innerHTML = `
            <div class="empty-state">
                <div>
                    <strong>${hasLinks ? "Nenhum link encontrado" : "Sua biblioteca está vazia"}</strong>
                    ${hasLinks ? "Altere os filtros ou a busca." : "Adicione o primeiro link útil."}
                </div>
            </div>
        `;
        return;
    }

    elements.grid.innerHTML = filtered.map(link => `
        <article class="link-card">
            <div class="link-card-top">
                <span class="link-domain">${escapeHtml(getDomain(link.url))}</span>
                <div class="card-actions">
                    <button class="card-action" type="button" data-edit="${escapeHtml(link.id)}" title="Editar" aria-label="Editar ${escapeHtml(link.title)}">✎</button>
                    <button class="card-action" type="button" data-delete="${escapeHtml(link.id)}" title="Excluir" aria-label="Excluir ${escapeHtml(link.title)}">×</button>
                </div>
            </div>
            <h2><a href="${escapeHtml(normalizeUrl(link.url))}" target="_blank" rel="noopener noreferrer">${escapeHtml(link.title)}</a></h2>
            <p class="link-notes">${escapeHtml(link.notes || "Sem anotações.")}</p>
            <div class="link-tags">
                <span class="link-tag">${escapeHtml(link.category)}</span>
                ${link.topic ? `<span class="link-tag">${escapeHtml(link.topic)}</span>` : ""}
            </div>
        </article>
    `).join("");
}

elements.form.addEventListener("submit", event => {
    event.preventDefault();
    const id = document.getElementById("linkId").value;
    const link = {
        id: id || (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`),
        title: document.getElementById("linkTitle").value.trim(),
        url: normalizeUrl(document.getElementById("linkUrl").value),
        category: document.getElementById("linkCategory").value.trim(),
        topic: document.getElementById("linkTopic").value.trim(),
        notes: document.getElementById("linkNotes").value.trim(),
        updatedAt: new Date().toISOString(),
    };

    if (!link.title || !link.url || !link.category) return;

    if (id) {
        links = links.map(item => item.id === id ? link : item);
    } else {
        links.unshift(link);
    }

    saveLinks();
    closeDialog();
    render();
});

document.getElementById("addLinkBtn").addEventListener("click", () => openDialog());
document.getElementById("headerAddBtn").addEventListener("click", () => openDialog());
document.getElementById("closeDialogBtn").addEventListener("click", closeDialog);
document.getElementById("cancelDialogBtn").addEventListener("click", closeDialog);

elements.categoryList.addEventListener("click", event => {
    const button = event.target.closest("[data-category]");
    if (!button) return;
    activeCategory = button.dataset.category;
    render();
});

document.querySelector(".collection-filter").addEventListener("click", () => {
    activeCategory = "Todos";
    render();
});

elements.grid.addEventListener("click", event => {
    const editButton = event.target.closest("[data-edit]");
    const deleteButton = event.target.closest("[data-delete]");
    if (editButton) {
        openDialog(links.find(link => link.id === editButton.dataset.edit));
    }
    if (deleteButton) {
        deleteLink(deleteButton.dataset.delete);
    }
});

elements.searchInput.addEventListener("input", render);
elements.topicFilter.addEventListener("change", render);

elements.dialog.addEventListener("click", event => {
    if (event.target === elements.dialog) closeDialog();
});

render();
