const API_URL = "https://api.alquran.cloud/v1/surah";
const CACHE_KEY = "hifz_tracker_status";

// DOM Elements
const surahGrid = document.getElementById('surahGrid');
const loadingIndicator = document.getElementById('loadingIndicator');
const searchInput = document.getElementById('searchInput');
const searchBar = document.querySelector('.search-bar');
const progressCircle = document.getElementById('progressCircle');
const progressPercentage = document.getElementById('progressPercentage');
const memorizedCountEl = document.getElementById('memorizedCount');
const reviewCountEl = document.getElementById('reviewCount');
const filterBtns = document.querySelectorAll('.filter-btn');
const resetBtn = document.getElementById('resetBtn');

// Modal Elements
const statusModal = document.getElementById('statusModal');
const closeModal = document.getElementById('closeModal');
const modalSurahName = document.getElementById('modalSurahName');
const statusBtns = document.querySelectorAll('.status-btn');

let surahsData = [];
// Structure: { "1": "memorized", "2": "memorizing", "3": "review" }
let userStatusData = JSON.parse(localStorage.getItem(CACHE_KEY)) || {};
let currentSelectedSurah = null;
let currentFilter = 'all';

// Initialize App
async function init() {
    await fetchSurahs();
    renderSurahs();
    updateDashboardStats();
    setupEventListeners();
}

async function fetchSurahs() {
    try {
        const response = await fetch(API_URL);
        const data = await response.json();
        surahsData = data.data; // Array of 114 surahs
        
        loadingIndicator.classList.add('hidden');
        searchBar.classList.remove('hidden');
    } catch (error) {
        console.error("Error fetching surahs:", error);
        loadingIndicator.innerHTML = '<p class="urdu-text mt-3" style="color:red">ڈیٹا لوڈ کرنے میں خرابی۔ براہ کرم انٹرنیٹ چیک کریں۔</p>';
    }
}

function renderSurahs(searchTerm = '') {
    surahGrid.innerHTML = '';
    
    let filteredSurahs = surahsData.filter(surah => {
        // Search filter
        const matchesSearch = surah.englishName.toLowerCase().includes(searchTerm.toLowerCase()) || 
                              surah.name.includes(searchTerm);
        
        // Status filter
        const status = userStatusData[surah.number] || 'none';
        const matchesStatus = currentFilter === 'all' || status === currentFilter;
        
        return matchesSearch && matchesStatus;
    });
    
    filteredSurahs.forEach((surah, index) => {
        const status = userStatusData[surah.number] || 'none';
        const card = document.createElement('div');
        
        // Add animation delay based on index for staggered effect
        card.style.animationDelay = `${(index % 15) * 0.05}s`;
        
        card.className = `surah-card glass-panel status-${status} slide-up`;
        card.innerHTML = `
            <div class="surah-header">
                <div class="surah-number">${surah.number}</div>
                <div class="surah-arabic arabic-text">${surah.name}</div>
            </div>
            <div class="surah-details">
                <span>${surah.englishName}</span>
                <span class="urdu-text">${surah.numberOfAyahs} آیات</span>
            </div>
            <div class="status-dot"></div>
        `;
        
        card.addEventListener('click', () => openModal(surah));
        surahGrid.appendChild(card);
    });
}

function openModal(surah) {
    currentSelectedSurah = surah.number;
    modalSurahName.textContent = surah.name;
    statusModal.classList.remove('hidden');
}

function closeModalHandler() {
    statusModal.classList.add('hidden');
    currentSelectedSurah = null;
}

function updateStatus(newStatus) {
    if (!currentSelectedSurah) return;
    
    if (newStatus === 'none') {
        delete userStatusData[currentSelectedSurah];
    } else {
        userStatusData[currentSelectedSurah] = newStatus;
    }
    
    // Save to local storage
    localStorage.setItem(CACHE_KEY, JSON.stringify(userStatusData));
    
    closeModalHandler();
    renderSurahs(searchInput.value);
    updateDashboardStats();
}

function updateDashboardStats() {
    const totalSurahs = 114;
    let memorized = 0;
    let review = 0;
    
    Object.values(userStatusData).forEach(status => {
        if (status === 'memorized') memorized++;
        if (status === 'review') review++;
    });
    
    memorizedCountEl.textContent = memorized;
    reviewCountEl.textContent = review;
    
    // Calculate percentage
    const percentage = Math.round((memorized / totalSurahs) * 100);
    progressPercentage.textContent = `${percentage}%`;
    
    // Update circular progress pie chart
    // 3.6deg = 1%
    const degree = percentage * 3.6;
    progressCircle.style.background = `conic-gradient(var(--gold) ${degree}deg, var(--glass-bg) ${degree}deg)`;
}

function setupEventListeners() {
    // Search
    searchInput.addEventListener('input', (e) => {
        renderSurahs(e.target.value);
    });
    
    // Modal Close
    closeModal.addEventListener('click', closeModalHandler);
    statusModal.addEventListener('click', (e) => {
        if (e.target === statusModal) closeModalHandler();
    });
    
    // Status Buttons Inside Modal
    statusBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const status = e.target.closest('.status-btn').dataset.status;
            updateStatus(status);
        });
    });
    
    // Filters
    filterBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            filterBtns.forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            currentFilter = e.target.dataset.filter;
            renderSurahs(searchInput.value);
        });
    });
    
    // Reset Data
    resetBtn.addEventListener('click', () => {
        if(confirm("کیا آپ واقعی تمام ڈیٹا ری سیٹ کرنا چاہتے ہیں؟ (Are you sure you want to reset all data?)")) {
            userStatusData = {};
            localStorage.removeItem(CACHE_KEY);
            renderSurahs(searchInput.value);
            updateDashboardStats();
        }
    });
}

// Start Application
document.addEventListener('DOMContentLoaded', init);
