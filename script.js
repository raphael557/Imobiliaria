const properties = [
    {
        id: 1,
        title: "Casa contemporânea",
        type: "Casa",
        location: "Jardim Acapulco, Guarujá",
        price: 1850000,
        bedrooms: 4,
        bathrooms: 3,
        area: 280,
        image: "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1000&q=85",
        description: "Uma residência contemporânea com ambientes amplos, excelente iluminação natural e área externa para aproveitar com a família."
    },
    {
        id: 2,
        title: "Apartamento elegante",
        type: "Apartamento",
        location: "Vila Nova Conceição, São Paulo",
        price: 980000,
        bedrooms: 3,
        bathrooms: 2,
        area: 115,
        image: "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1000&q=85",
        description: "Apartamento sofisticado, com planta funcional, acabamentos modernos e localização privilegiada."
    },
    {
        id: 3,
        title: "Refúgio com piscina",
        type: "Casa",
        location: "Massaguaçu, Caraguatatuba",
        price: 1250000,
        bedrooms: 3,
        bathrooms: 3,
        area: 220,
        image: "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1000&q=85",
        description: "Uma casa para quem busca tranquilidade, conforto e momentos especiais em uma localização próxima à natureza."
    },
    {
        id: 4,
        title: "Cobertura exclusiva",
        type: "Cobertura",
        location: "Centro, São Paulo",
        price: 2100000,
        bedrooms: 3,
        bathrooms: 3,
        area: 190,
        image: "https://images.unsplash.com/photo-1600607687644-c7171b42498f?auto=format&fit=crop&w=1000&q=85",
        description: "Cobertura com espaços generosos, vista privilegiada e uma proposta de moradia diferenciada."
    },
    {
        id: 5,
        title: "Casa minimalista",
        type: "Casa",
        location: "Indaiá, Caraguatatuba",
        price: 750000,
        bedrooms: 3,
        bathrooms: 2,
        area: 160,
        image: "https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?auto=format&fit=crop&w=1000&q=85",
        description: "Projeto minimalista com integração dos ambientes e excelente aproveitamento dos espaços."
    },
    {
        id: 6,
        title: "Apartamento moderno",
        type: "Apartamento",
        location: "Jardins, São Paulo",
        price: 1350000,
        bedrooms: 2,
        bathrooms: 2,
        area: 95,
        image: "https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1000&q=85",
        description: "Apartamento moderno, com decoração elegante e localização estratégica para a rotina urbana."
    }
];

const propertyGrid = document.getElementById("propertyGrid");
const searchInput = document.getElementById("search");
const typeFilter = document.getElementById("typeFilter");
const searchButton = document.getElementById("searchButton");
const emptyMessage = document.getElementById("emptyMessage");

let favorites = [];

function formatPrice(price) {
    return price.toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL",
        maximumFractionDigits: 0
    });
}

function renderProperties(list) {
    propertyGrid.innerHTML = "";

    emptyMessage.hidden = list.length > 0;

    list.forEach(property => {
        const isFavorite = favorites.includes(property.id);

        const card = document.createElement("article");
        card.className = "property-card";

        card.innerHTML = `
            <div class="property-image">
                <img src="${property.image}" alt="${property.title}" loading="lazy">
                <span class="property-tag">${property.type}</span>
                <button
                    class="favorite-button ${isFavorite ? "active" : ""}"
                    aria-label="Favoritar ${property.title}"
                    aria-pressed="${isFavorite}"
                    data-favorite="${property.id}"
                >${isFavorite ? "♥" : "♡"}</button>
            </div>

            <div class="property-info">
                <h3>${property.title}</h3>
                <p class="property-location">⌖ ${property.location}</p>

                <div class="property-features">
                    <span>${property.bedrooms} quartos</span>
                    <span>${property.bathrooms} banheiros</span>
                    <span>${property.area} m²</span>
                </div>

                <div class="property-bottom">
                    <span class="property-price">${formatPrice(property.price)}</span>
                    <button class="details-button" data-details="${property.id}">
                        Ver detalhes ↗
                    </button>
                </div>
            </div>
        `;

        propertyGrid.appendChild(card);
    });
}

function filterProperties() {
    const search = searchInput.value.toLowerCase().trim();
    const selectedType = typeFilter.value;

    const filtered = properties.filter(property => {
        const matchesSearch =
            property.title.toLowerCase().includes(search) ||
            property.location.toLowerCase().includes(search) ||
            property.type.toLowerCase().includes(search);

        const matchesType =
            selectedType === "" || property.type === selectedType;

        return matchesSearch && matchesType;
    });

    renderProperties(filtered);
}

searchButton.addEventListener("click", filterProperties);

searchInput.addEventListener("input", filterProperties);

typeFilter.addEventListener("change", filterProperties);

propertyGrid.addEventListener("click", event => {
    const favoriteButton = event.target.closest("[data-favorite]");
    const detailsButton = event.target.closest("[data-details]");

    if (favoriteButton) {
        const id = Number(favoriteButton.dataset.favorite);

        if (favorites.includes(id)) {
            favorites = favorites.filter(favoriteId => favoriteId !== id);
        } else {
            favorites.push(id);
        }

        filterProperties();
    }

    if (detailsButton) {
        const id = Number(detailsButton.dataset.details);
        openModal(id);
    }
});

const modal = document.getElementById("propertyModal");
const closeModalButton = document.getElementById("closeModal");

function openModal(id) {
    const property = properties.find(item => item.id === id);

    if (!property) return;

    document.getElementById("modalImage").src = property.image;
    document.getElementById("modalImage").alt = property.title;
    document.getElementById("modalType").textContent = property.type;
    document.getElementById("modalTitle").textContent = property.title;
    document.getElementById("modalLocation").textContent = property.location;
    document.getElementById("modalPrice").textContent = formatPrice(property.price);
    document.getElementById("modalDescription").textContent = property.description;

    const message = encodeURIComponent(
        `Olá! Tenho interesse no imóvel: ${property.title}, localizado em ${property.location}.`
    );

    // Substitua pelo número real da imobiliária, com código do país e DDD.
    const whatsappNumber = "5511999999999";

    document.getElementById("modalContact").href =
        `https://wa.me/${whatsappNumber}?text=${message}`;

    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
}

function closeModal() {
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
}

closeModalButton.addEventListener("click", closeModal);

modal.addEventListener("click", event => {
    if (event.target === modal) {
        closeModal();
    }
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        closeModal();
    }
});

renderProperties(properties);