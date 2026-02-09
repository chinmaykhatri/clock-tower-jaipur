/* ==========================================
   Clock Tower Jaipur | Admin Panel JavaScript
   ========================================== */

document.addEventListener('DOMContentLoaded', function () {
    // Check if already logged in
    if (sessionStorage.getItem('adminLoggedIn') === 'true') {
        showDashboard();
    }

    // Initialize event listeners
    initLogin();
    initNavigation();
    initFilters();
    initModal();
});

/* ==========================================
   Authentication
   ========================================== */
function initLogin() {
    const loginForm = document.getElementById('loginForm');
    const logoutBtn = document.getElementById('logoutBtn');

    if (loginForm) {
        loginForm.addEventListener('submit', function (e) {
            e.preventDefault();
            const password = document.getElementById('password').value;

            // Check password (from config or default)
            const correctPassword = typeof ADMIN_PASSWORD !== 'undefined' ? ADMIN_PASSWORD : 'clocktower2024';

            if (password === correctPassword) {
                sessionStorage.setItem('adminLoggedIn', 'true');
                showDashboard();
                loadReservations();
            } else {
                alert('Incorrect password. Please try again.');
            }
        });
    }

    if (logoutBtn) {
        logoutBtn.addEventListener('click', function () {
            sessionStorage.removeItem('adminLoggedIn');
            location.reload();
        });
    }
}

function showDashboard() {
    document.getElementById('loginScreen').style.display = 'none';
    document.getElementById('adminDashboard').style.display = 'flex';

    // Initialize Supabase and load data
    if (typeof initSupabase === 'function') {
        initSupabase();
    }
    loadReservations();
}

/* ==========================================
   Navigation
   ========================================== */
function initNavigation() {
    const navItems = document.querySelectorAll('.nav-item[data-view]');

    navItems.forEach(item => {
        item.addEventListener('click', function (e) {
            e.preventDefault();
            const view = this.dataset.view;

            // Update active state
            navItems.forEach(nav => nav.classList.remove('active'));
            this.classList.add('active');

            // Show corresponding view
            document.querySelectorAll('.view-section').forEach(section => {
                section.style.display = 'none';
            });

            const viewSection = document.getElementById(view + 'View');
            if (viewSection) {
                viewSection.style.display = 'block';
            }

            // Update header
            const titles = {
                reservations: { title: 'Reservations', subtitle: 'Manage all table reservations' },
                stats: { title: 'Statistics', subtitle: 'View reservation trends and analytics' }
            };

            if (titles[view]) {
                document.getElementById('pageTitle').textContent = titles[view].title;
                document.getElementById('pageSubtitle').textContent = titles[view].subtitle;
            }
        });
    });

    // Refresh button
    const refreshBtn = document.getElementById('refreshBtn');
    if (refreshBtn) {
        refreshBtn.addEventListener('click', loadReservations);
    }
}

/* ==========================================
   Filters
   ========================================== */
function initFilters() {
    const filterStatus = document.getElementById('filterStatus');
    const filterDate = document.getElementById('filterDate');
    const clearFilters = document.getElementById('clearFilters');

    if (filterStatus) {
        filterStatus.addEventListener('change', applyFilters);
    }

    if (filterDate) {
        filterDate.addEventListener('change', applyFilters);
    }

    if (clearFilters) {
        clearFilters.addEventListener('click', function () {
            filterStatus.value = '';
            filterDate.value = '';
            loadReservations();
        });
    }
}

function applyFilters() {
    const status = document.getElementById('filterStatus').value;
    const date = document.getElementById('filterDate').value;
    loadReservations({ status, date });
}

/* ==========================================
   Load Reservations
   ========================================== */
async function loadReservations(filters = {}) {
    const tbody = document.getElementById('reservationsBody');
    const emptyState = document.getElementById('emptyState');
    const tableContainer = document.querySelector('.table-container');

    // Show loading
    tbody.innerHTML = `
    <tr class="loading-row">
      <td colspan="7">
        <div class="loading-spinner"></div>
        <span>Loading reservations...</span>
      </td>
    </tr>
  `;

    // Try to load from Supabase
    if (typeof getReservations === 'function') {
        try {
            const result = await getReservations(filters);

            if (result.error) {
                throw new Error(result.error);
            }

            const reservations = result.data || [];
            displayReservations(reservations);
            updateStats(reservations);

        } catch (err) {
            console.error('Error loading reservations:', err);
            displayNoConnection();
        }
    } else {
        displayNoConnection();
    }
}

function displayReservations(reservations) {
    const tbody = document.getElementById('reservationsBody');
    const emptyState = document.getElementById('emptyState');
    const tableContainer = document.querySelector('.table-container');

    if (reservations.length === 0) {
        tableContainer.style.display = 'none';
        emptyState.style.display = 'block';
        return;
    }

    tableContainer.style.display = 'block';
    emptyState.style.display = 'none';

    tbody.innerHTML = reservations.map(res => `
    <tr data-id="${res.id}">
      <td>
        <div class="guest-info">
          <span class="guest-name">${escapeHtml(res.name)}</span>
          ${res.message ? `<span class="guest-note">${escapeHtml(res.message)}</span>` : ''}
        </div>
      </td>
      <td>${escapeHtml(res.phone)}</td>
      <td>${formatDate(res.date)} at ${formatTime(res.time)}</td>
      <td>${escapeHtml(res.guests)}</td>
      <td>${escapeHtml(res.seating || 'Any')}</td>
      <td><span class="status-badge status-${res.status}">${res.status}</span></td>
      <td>
        <div class="action-buttons">
          <button class="action-btn view" onclick="viewReservation('${res.id}')" title="View Details">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
          </button>
          ${res.status === 'pending' ? `
            <button class="action-btn confirm" onclick="updateStatus('${res.id}', 'confirmed')" title="Confirm">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>
            </button>
            <button class="action-btn cancel" onclick="updateStatus('${res.id}', 'cancelled')" title="Cancel">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          ` : ''}
        </div>
      </td>
    </tr>
  `).join('');
}

function displayNoConnection() {
    const tbody = document.getElementById('reservationsBody');
    tbody.innerHTML = `
    <tr class="loading-row">
      <td colspan="7">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="width:48px;height:48px;color:#9ca3af;margin-bottom:12px;">
          <path d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"/>
        </svg>
        <p style="color:#6b7280;font-weight:500;">Database not connected</p>
        <p style="color:#9ca3af;font-size:0.85rem;margin-top:8px;">
          Configure Supabase in <code>supabase-config.js</code> to view reservations.
        </p>
      </td>
    </tr>
  `;
}

function updateStats(reservations) {
    const today = new Date().toISOString().split('T')[0];

    const pending = reservations.filter(r => r.status === 'pending').length;
    const confirmed = reservations.filter(r => r.status === 'confirmed').length;
    const todayCount = reservations.filter(r => r.date === today).length;
    const total = reservations.length;

    document.getElementById('pendingCount').textContent = pending;
    document.getElementById('confirmedCount').textContent = confirmed;
    document.getElementById('todayCount').textContent = todayCount;
    document.getElementById('totalCount').textContent = total;
}

/* ==========================================
   Reservation Actions
   ========================================== */
let currentReservation = null;

async function viewReservation(id) {
    // Find reservation (would normally fetch from API)
    const result = await getReservations();
    if (result.error) return;

    const reservation = result.data.find(r => r.id === id);
    if (!reservation) return;

    currentReservation = reservation;

    // Populate modal
    const modalBody = document.getElementById('modalBody');
    modalBody.innerHTML = `
    <div class="detail-row">
      <span class="detail-label">Guest Name</span>
      <span class="detail-value">${escapeHtml(reservation.name)}</span>
    </div>
    <div class="detail-row">
      <span class="detail-label">Phone</span>
      <span class="detail-value"><a href="tel:${reservation.phone}">${escapeHtml(reservation.phone)}</a></span>
    </div>
    <div class="detail-row">
      <span class="detail-label">Date</span>
      <span class="detail-value">${formatDate(reservation.date)}</span>
    </div>
    <div class="detail-row">
      <span class="detail-label">Time</span>
      <span class="detail-value">${formatTime(reservation.time)}</span>
    </div>
    <div class="detail-row">
      <span class="detail-label">Guests</span>
      <span class="detail-value">${escapeHtml(reservation.guests)}</span>
    </div>
    <div class="detail-row">
      <span class="detail-label">Seating</span>
      <span class="detail-value">${escapeHtml(reservation.seating || 'No preference')}</span>
    </div>
    <div class="detail-row">
      <span class="detail-label">Status</span>
      <span class="detail-value"><span class="status-badge status-${reservation.status}">${reservation.status}</span></span>
    </div>
    ${reservation.message ? `
    <div class="detail-row" style="flex-direction:column;align-items:flex-start;gap:8px;">
      <span class="detail-label">Special Requests</span>
      <span class="detail-value" style="text-align:left;">${escapeHtml(reservation.message)}</span>
    </div>
    ` : ''}
    <div class="detail-row">
      <span class="detail-label">Submitted</span>
      <span class="detail-value">${formatDateTime(reservation.created_at)}</span>
    </div>
  `;

    // Update footer actions based on status
    const modalFooter = document.getElementById('modalFooter');
    if (reservation.status === 'pending') {
        modalFooter.innerHTML = `
      <button class="btn btn-sm btn-cancel" onclick="updateStatus('${reservation.id}', 'cancelled'); closeModal();">Cancel</button>
      <button class="btn btn-sm btn-confirm" onclick="updateStatus('${reservation.id}', 'confirmed'); closeModal();">Confirm</button>
    `;
    } else if (reservation.status === 'confirmed') {
        modalFooter.innerHTML = `
      <button class="btn btn-sm btn-cancel" onclick="updateStatus('${reservation.id}', 'cancelled'); closeModal();">Cancel</button>
      <button class="btn btn-sm btn-complete" onclick="updateStatus('${reservation.id}', 'completed'); closeModal();">Mark Complete</button>
    `;
    } else {
        modalFooter.innerHTML = `
      <button class="btn btn-secondary" onclick="closeModal();">Close</button>
    `;
    }

    // Show modal
    document.getElementById('reservationModal').classList.add('active');
}

async function updateStatus(id, status) {
    if (typeof updateReservationStatus !== 'function') {
        alert('Database not connected. Cannot update status.');
        return;
    }

    const result = await updateReservationStatus(id, status);

    if (result.error) {
        alert('Error updating status: ' + result.error);
        return;
    }

    // Reload table
    loadReservations();

    // Show notification
    const messages = {
        confirmed: '✅ Reservation confirmed!',
        cancelled: '❌ Reservation cancelled.',
        completed: '✓ Reservation marked as completed.'
    };

    showAdminNotification(messages[status] || 'Status updated.');
}

/* ==========================================
   Modal
   ========================================== */
function initModal() {
    const modal = document.getElementById('reservationModal');
    const closeBtn = document.getElementById('modalClose');

    if (closeBtn) {
        closeBtn.addEventListener('click', closeModal);
    }

    // Close on backdrop click
    modal.addEventListener('click', function (e) {
        if (e.target === modal) {
            closeModal();
        }
    });

    // Close on Escape
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && modal.classList.contains('active')) {
            closeModal();
        }
    });
}

function closeModal() {
    document.getElementById('reservationModal').classList.remove('active');
    currentReservation = null;
}

/* ==========================================
   Utilities
   ========================================== */
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function formatDate(dateStr) {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-IN', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric'
    });
}

function formatTime(timeStr) {
    if (!timeStr) return '';
    const [hours, minutes] = timeStr.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour % 12 || 12;
    return `${hour12}:${minutes} ${ampm}`;
}

function formatDateTime(dateTimeStr) {
    if (!dateTimeStr) return '';
    const date = new Date(dateTimeStr);
    return date.toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
    });
}

function showAdminNotification(message) {
    const existing = document.querySelector('.admin-notification');
    if (existing) existing.remove();

    const notification = document.createElement('div');
    notification.className = 'admin-notification';
    notification.innerHTML = `<span>${message}</span>`;

    Object.assign(notification.style, {
        position: 'fixed',
        bottom: '24px',
        right: '24px',
        background: '#1f2937',
        color: '#fff',
        padding: '12px 20px',
        borderRadius: '8px',
        boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
        zIndex: '9999',
        animation: 'slideIn 0.3s ease'
    });

    document.body.appendChild(notification);
    setTimeout(() => notification.remove(), 3000);
}
