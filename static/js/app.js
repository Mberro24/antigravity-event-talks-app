// State Management
let releaseNotesData = [];
let selectedUpdates = new Set(); // Stores unique IDs of selected updates
let currentFilter = 'all';
let searchQuery = '';

// DOM Elements
const feedStream = document.getElementById('feedStream');
const feedLoader = document.getElementById('feedLoader');
const emptyState = document.getElementById('emptyState');
const errorState = document.getElementById('errorState');
const errorMessage = document.getElementById('errorMessage');
const btnRefresh = document.getElementById('btnRefresh');
const syncStatus = document.getElementById('syncStatus');
const statusText = syncStatus.querySelector('.status-text');
const searchInput = document.getElementById('searchInput');
const btnClearSearch = document.getElementById('btnClearSearch');
const filterPills = document.getElementById('filterPills');
const btnResetFilters = document.getElementById('btnResetFilters');
const btnRetryFetch = document.getElementById('btnRetryFetch');

// Counters
const countAll = document.getElementById('countAll');
const countFeatures = document.getElementById('countFeatures');
const countIssues = document.getElementById('countIssues');
const countDeprecations = document.getElementById('countDeprecations');
const statCards = document.querySelectorAll('.stat-card');

// Selection Bar
const selectionBar = document.getElementById('selectionBar');
const selectionCount = document.getElementById('selectionCount');
const btnClearSelection = document.getElementById('btnClearSelection');
const btnTweetSelected = document.getElementById('btnTweetSelected');

// Modal Elements
const tweetModal = document.getElementById('tweetModal');
const btnModalClose = document.getElementById('btnModalClose');
const btnModalCancel = document.getElementById('btnModalCancel');
const tweetContent = document.getElementById('tweetContent');
const btnTweetConfirm = document.getElementById('btnTweetConfirm');
const charCount = document.getElementById('charCount');
const progressCircle = document.getElementById('progressCircle');
const tagPills = document.querySelectorAll('.tag-pill');
const tweetLinkPreviewDesc = document.getElementById('tweetLinkPreviewDesc');

// Progress Ring Setup
const radius = progressCircle.r.baseVal.value;
const circumference = radius * 2 * Math.PI;
progressCircle.style.strokeDasharray = `${circumference} ${circumference}`;
progressCircle.style.strokeDashoffset = circumference;

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
    fetchReleaseNotes();
    setupEventListeners();
});

// Event Listeners Setup
function setupEventListeners() {
    // Refresh buttons
    btnRefresh.addEventListener('click', () => fetchReleaseNotes(true));
    btnRetryFetch.addEventListener('click', () => fetchReleaseNotes(true));

    // Search input handlers
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase().trim();
        toggleClearSearchButton();
        renderFeed();
    });

    btnClearSearch.addEventListener('click', () => {
        searchInput.value = '';
        searchQuery = '';
        toggleClearSearchButton();
        renderFeed();
        searchInput.focus();
    });

    // Keyboard shortcut for search (Ctrl + K or Cmd + K)
    document.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
            e.preventDefault();
            searchInput.focus();
        }
        // Escape to close modal
        if (e.key === 'Escape' && !tweetModal.classList.contains('hidden')) {
            closeComposerModal();
        }
    });

    // Filter Pills
    filterPills.addEventListener('click', (e) => {
        const pill = e.target.closest('.filter-pill');
        if (!pill) return;

        // Update active class
        document.querySelectorAll('.filter-pill').forEach(p => p.classList.remove('active'));
        pill.classList.add('active');

        // Update statistics cards active class to match
        const filterVal = pill.getAttribute('data-filter');
        updateActiveStatCard(filterVal);

        currentFilter = filterVal;
        renderFeed();
    });

    // Statistics Cards (Quick Filter Toggles)
    statCards.forEach(card => {
        card.addEventListener('click', () => {
            statCards.forEach(c => c.classList.remove('active'));
            card.classList.add('active');

            const type = card.getAttribute('data-type');
            
            // Sync with filter pill
            document.querySelectorAll('.filter-pill').forEach(p => {
                p.classList.toggle('active', p.getAttribute('data-filter') === type);
            });

            currentFilter = type;
            renderFeed();
        });
    });

    // Reset Filters Button
    btnResetFilters.addEventListener('click', resetFilters);

    // Selection Bar Actions
    btnClearSelection.addEventListener('click', clearAllSelections);
    btnTweetSelected.addEventListener('click', openComposerModal);

    // Modal Actions
    btnModalClose.addEventListener('click', closeComposerModal);
    btnModalCancel.addEventListener('click', closeComposerModal);
    tweetContent.addEventListener('input', updateCharCount);
    btnTweetConfirm.addEventListener('click', triggerTweetShare);

    // Tag pills injection in composer
    tagPills.forEach(pill => {
        pill.addEventListener('click', () => {
            const tag = pill.getAttribute('data-tag');
            insertHashtag(tag);
        });
    });
}

// Fetch Release Notes from Flask API
async function fetchReleaseNotes(forceRefresh = false) {
    showLoader();
    hideError();
    hideEmpty();
    
    // Animate button
    btnRefresh.classList.add('spinning');
    statusText.textContent = 'Syncing BQ feed...';
    syncStatus.classList.add('updating');

    try {
        const url = `/api/release-notes${forceRefresh ? '?refresh=true' : ''}`;
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error(`HTTP error! Status: ${response.status}`);
        }
        
        const data = await response.json();
        releaseNotesData = data.entries || [];
        
        // Update sync status text
        const syncDate = new Date(data.last_fetched * 1000);
        statusText.textContent = `Synced: ${syncDate.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}`;
        syncStatus.classList.remove('updating');

        // Update stats counters
        calculateAndSetCounters();

        // Render contents
        renderFeed();
    } catch (error) {
        console.error('Fetch error:', error);
        statusText.textContent = 'Sync failed';
        syncStatus.classList.remove('updating');
        showError(error.message || 'Unable to load release notes from the server.');
    } finally {
        btnRefresh.classList.remove('spinning');
        hideLoader();
    }
}

// Helpers for UI state transitions
function showLoader() {
    feedLoader.classList.remove('hidden');
    feedStream.classList.add('hidden');
}

function hideLoader() {
    feedLoader.classList.add('hidden');
    feedStream.classList.remove('hidden');
}

function showError(msg) {
    errorMessage.textContent = msg;
    errorState.classList.remove('hidden');
    feedStream.classList.add('hidden');
}

function hideError() {
    errorState.classList.add('hidden');
}

function showEmpty() {
    emptyState.classList.remove('hidden');
}

function hideEmpty() {
    emptyState.classList.add('hidden');
}

function toggleClearSearchButton() {
    if (searchQuery.length > 0) {
        btnClearSearch.style.display = 'flex';
    } else {
        btnClearSearch.style.display = 'none';
    }
}

function updateActiveStatCard(filterType) {
    statCards.forEach(card => {
        const cardType = card.getAttribute('data-type');
        card.classList.toggle('active', cardType === filterType);
    });
}

function resetFilters() {
    searchInput.value = '';
    searchQuery = '';
    toggleClearSearchButton();

    document.querySelectorAll('.filter-pill').forEach(p => {
        p.classList.toggle('active', p.getAttribute('data-filter') === 'all');
    });
    updateActiveStatCard('all');

    currentFilter = 'all';
    renderFeed();
}

// Stats Calculation
function calculateAndSetCounters() {
    let allCount = 0;
    let featureCount = 0;
    let issueCount = 0;
    let deprecationCount = 0;

    releaseNotesData.forEach(entry => {
        entry.updates.forEach(up => {
            allCount++;
            if (up.type === 'Feature') featureCount++;
            else if (up.type === 'Issue') issueCount++;
            else if (up.type === 'Deprecation' || up.type === 'Breaking') deprecationCount++;
        });
    });

    countAll.textContent = allCount;
    countFeatures.textContent = featureCount;
    countIssues.textContent = issueCount;
    countDeprecations.textContent = deprecationCount;
}

// Feed Rendering Engine
function renderFeed() {
    feedStream.innerHTML = '';
    let visibleEntriesCount = 0;

    releaseNotesData.forEach((dateGroup, groupIdx) => {
        // Filter updates in this date group
        const filteredUpdates = dateGroup.updates.filter(update => {
            let matchesFilter = false;
            if (currentFilter === 'all') {
                matchesFilter = true;
            } else if (currentFilter === 'Feature') {
                matchesFilter = update.type === 'Feature';
            } else if (currentFilter === 'Issue') {
                matchesFilter = update.type === 'Issue';
            } else if (currentFilter === 'Deprecation') {
                matchesFilter = update.type === 'Deprecation' || update.type === 'Breaking';
            } else if (currentFilter === 'Other') {
                matchesFilter = update.type !== 'Feature' && update.type !== 'Issue' && update.type !== 'Deprecation' && update.type !== 'Breaking';
            }
            
            const textToSearch = `${update.type} ${update.text}`.toLowerCase();
            const matchesSearch = searchQuery === '' || textToSearch.includes(searchQuery);

            return matchesFilter && matchesSearch;
        });

        if (filteredUpdates.length === 0) return; // Skip date if no updates match

        visibleEntriesCount += filteredUpdates.length;

        // Create Date Group Node
        const dateGroupEl = document.createElement('section');
        dateGroupEl.className = 'date-group';
        dateGroupEl.setAttribute('aria-label', `Updates for ${dateGroup.date}`);

        // Date Group Header
        dateGroupEl.innerHTML = `
            <div class="date-header">
                <div class="date-node"></div>
                <h2 class="date-title">${dateGroup.date}</h2>
            </div>
        `;

        // Render updates in this date group
        filteredUpdates.forEach((update, updateIdx) => {
            const updateId = `${groupIdx}_${updateIdx}`;
            const isSelected = selectedUpdates.has(updateId);

            const card = document.createElement('div');
            card.className = `update-card ${isSelected ? 'selected' : ''}`;
            card.dataset.id = updateId;
            card.dataset.date = dateGroup.date;
            card.dataset.type = update.type;
            card.dataset.link = dateGroup.link;
            card.dataset.text = update.text;

            // Map Badge Type class
            let badgeClass = 'badge-update';
            if (update.type === 'Feature') badgeClass = 'badge-feature';
            else if (update.type === 'Issue') badgeClass = 'badge-issue';
            else if (update.type === 'Deprecation' || update.type === 'Breaking') badgeClass = 'badge-deprecation';

            card.innerHTML = `
                <div class="card-selector">
                    <div class="custom-checkbox ${isSelected ? 'selected' : ''}">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                            <polyline points="20 6 9 17 4 12"></polyline>
                        </svg>
                    </div>
                </div>
                <div class="card-body">
                    <div class="card-header-info">
                        <span class="badge ${badgeClass}">${update.type}</span>
                        <div class="card-actions">
                            <button class="btn-icon-only btn-quick-tweet" title="Tweet this specific update" aria-label="Tweet this specific update">
                                <svg width="14" height="14" fill="currentColor" viewBox="0 0 24 24">
                                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                                </svg>
                            </button>
                        </div>
                    </div>
                    <div class="update-description">
                        ${update.html}
                    </div>
                </div>
            `;

            // Card click behavior (Toggles selection)
            card.addEventListener('click', (e) => {
                // If quick tweet button is clicked, we trigger composition directly without selecting card
                if (e.target.closest('.btn-quick-tweet')) {
                    e.stopPropagation();
                    openQuickComposer(card);
                    return;
                }
                
                // Allow links inside the description to be clickable without selecting the card
                if (e.target.tagName === 'A') {
                    e.stopPropagation();
                    return;
                }

                toggleCardSelection(card);
            });

            dateGroupEl.appendChild(card);
        });

        feedStream.appendChild(dateGroupEl);
    });

    // Toggle Empty State
    if (visibleEntriesCount === 0) {
        showEmpty();
    } else {
        hideEmpty();
    }
}

// Selection Management
function toggleCardSelection(card) {
    const id = card.dataset.id;
    
    if (selectedUpdates.has(id)) {
        selectedUpdates.delete(id);
        card.classList.remove('selected');
        card.querySelector('.custom-checkbox').classList.remove('selected');
    } else {
        selectedUpdates.add(id);
        card.classList.add('selected');
        card.querySelector('.custom-checkbox').classList.add('selected');
    }

    updateSelectionBar();
}

function clearAllSelections() {
    selectedUpdates.clear();
    document.querySelectorAll('.update-card').forEach(card => {
        card.classList.remove('selected');
        card.querySelector('.custom-checkbox').classList.remove('selected');
    });
    updateSelectionBar();
}

function updateSelectionBar() {
    const size = selectedUpdates.size;
    selectionCount.textContent = size;
    
    // Grammar adjustment
    const textSpan = selectionBar.querySelector('.selection-text');
    textSpan.textContent = size === 1 ? 'update selected to share' : 'updates selected to share';

    if (size > 0) {
        selectionBar.classList.add('visible');
    } else {
        selectionBar.classList.remove('visible');
    }
}

// Tweet Generation Logic
function getSelectedCardsData() {
    const cards = [];
    selectedUpdates.forEach(id => {
        const cardEl = document.querySelector(`.update-card[data-id="${id}"]`);
        if (cardEl) {
            cards.push({
                type: cardEl.dataset.type,
                date: cardEl.dataset.date,
                link: cardEl.dataset.link,
                text: cardEl.dataset.text
            });
        }
    });
    return cards;
}

// Direct quick tweet compose
function openQuickComposer(cardEl) {
    clearAllSelections();
    selectedUpdates.add(cardEl.dataset.id);
    cardEl.classList.add('selected');
    cardEl.querySelector('.custom-checkbox').classList.add('selected');
    updateSelectionBar();
    openComposerModal();
}

function openComposerModal() {
    const selectedData = getSelectedCardsData();
    if (selectedData.length === 0) return;

    let baseText = "";
    let baseLink = selectedData[0].link;

    if (selectedData.length === 1) {
        const item = selectedData[0];
        // Shorten update text if needed to make it look clean
        const cleanedText = cleanTextForTweet(item.text);
        baseText = `BigQuery ${item.type} (${item.date}):\n"${cleanedText}"\n\n`;
    } else {
        // Multiple updates selected
        baseText = `Google BigQuery Release Notes (${selectedData[0].date} & more):\n`;
        selectedData.forEach(item => {
            const cleanedText = cleanTextForTweet(item.text);
            const snippet = cleanedText.length > 70 ? cleanedText.substring(0, 67) + "..." : cleanedText;
            baseText += `• [${item.type}] ${snippet}\n`;
        });
        baseText += `\n`;
    }

    // Append URL & hashtags
    const linkStr = `Details: ${baseLink}\n\n`;
    const tagStr = `#BigQuery #GoogleCloud`;
    
    // Set initial text
    tweetContent.value = baseText + linkStr + tagStr;
    
    // Update preview card domain/link description
    tweetLinkPreviewDesc.textContent = selectedData.length === 1 
        ? `BigQuery Release Notes anchor for ${selectedData[0].date}`
        : `${selectedData.length} release updates selected`;

    // Open Modal
    tweetModal.classList.remove('hidden');
    setTimeout(() => {
        tweetModal.classList.add('visible');
        tweetContent.focus();
        updateCharCount();
    }, 10);
}

function closeComposerModal() {
    tweetModal.classList.remove('visible');
    setTimeout(() => {
        tweetModal.classList.add('hidden');
    }, 250);
}

function cleanTextForTweet(text) {
    // Replace tabs/multiple spaces/newlines
    return text.replace(/\s+/g, ' ').trim();
}

// Dynamic Character counter and circular progress ring
function updateCharCount() {
    const limit = 280;
    const text = tweetContent.value;
    const remaining = limit - text.length;
    
    charCount.textContent = remaining;

    // Ring animation
    const progress = Math.min(text.length / limit, 1);
    const offset = circumference - (progress * circumference);
    progressCircle.style.strokeDashoffset = offset;

    // Adjust ring colors based on thresholds
    if (remaining < 0) {
        progressCircle.style.stroke = 'var(--accent-red)';
        charCount.style.color = 'var(--accent-red)';
        btnTweetConfirm.disabled = true;
    } else if (remaining <= 20) {
        progressCircle.style.stroke = 'var(--accent-deprecation)';
        charCount.style.color = 'var(--accent-deprecation)';
        btnTweetConfirm.disabled = false;
    } else {
        progressCircle.style.stroke = 'var(--accent-blue)';
        charCount.style.color = 'var(--text-secondary)';
        btnTweetConfirm.disabled = false;
    }
}

// Inject Hashtags safely
function insertHashtag(tag) {
    const text = tweetContent.value;
    
    if (text.includes(tag)) {
        // Remove it if already there
        tweetContent.value = text.replace(new RegExp(`\\s*${tag}`, 'g'), '').trim();
    } else {
        // Append it
        tweetContent.value = `${text} ${tag}`.trim();
    }
    
    updateCharCount();
    tweetContent.focus();
}

// Share Intent opening
function triggerTweetShare() {
    const text = tweetContent.value;
    if (text.length > 280) return; // Prevent sharing if too long

    const twitterIntentUrl = `https://x.com/intent/tweet?text=${encodeURIComponent(text)}`;
    window.open(twitterIntentUrl, '_blank', 'noopener,noreferrer');
    
    closeComposerModal();
    clearAllSelections();
}
