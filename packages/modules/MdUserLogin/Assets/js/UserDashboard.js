// MdUserLogin/Assets/js/UserDashboard.js
document.addEventListener('DOMContentLoaded', () => {
       

    let availableCategories = [];
    
    const elements = {
        productName: document.getElementById('productName'),
        categoryJson: document.getElementById("categoryJson"),
        supportedCoreVersion: document.getElementById("supportedCoreVersion"),
        githubUrl: document.getElementById("githubUrl"),
        paymentCategory: document.getElementById("paymentCategory"),
        productPrice: document.getElementById("productPrice"),
        productPriceDisplay: document.getElementById("productPriceDisplay"),
        productStatus: document.getElementById('productStatus'),
        githubToken: document.getElementById("githubToken"),
        shortDescription: document.getElementById("shortDescription"),
        productTypeSelect: document.getElementById('productTypeSelect'),
        drawer: document.getElementById('sectionDrawer'),
        title: document.getElementById('modalLabel'),
        submitBtn: document.getElementById('submitBtn'),
        tableInfo: document.getElementById('tableInfo'),
        paginationNav: document.getElementById('paginationNav'),
        filterBar: document.getElementById('filterBar'),
        tableBody: document.getElementById('tableBody')
    };

    function safeLoaderOpen() {
        try {
            if (typeof fx_lifetech_button_loader_open === 'function') {
                fx_lifetech_button_loader_open();
            }
        } catch (_) {}
    }

    function safeLoaderClose() {
        try {
            if (typeof fx_lifetech_button_loader_close === 'function') {
                fx_lifetech_button_loader_close();
            }
        } catch (_) {}
    }
        
    let products = [];
    let search = '';
    let filterType = 'all';
    let filterApproval = 'all';
    let entriesPerPage = 10;
    let page = 1;
    let editId = null;
    let showFilters = false;
                
    // State
    let selectedCategories = new Set(); 
    let packageState = [];
    
    // DOM Elements for Categories
    const container = document.getElementById('multiSelectContainer');
    const selectBox = document.getElementById('customSelectBox');
    const dropdownMenu = document.getElementById('customDropdownMenu');
    const optionsContainer = document.getElementById('dropdownOptionsContainer');
    const tagsContainer = document.getElementById('selectedTagsContainer');
    const placeholder = document.getElementById('selectPlaceholder');
    const hiddenSelect = document.getElementById('categoryJson');

    // Dashboard User Greeting
     const userDetailsKey = document.getElementById("root")?.dataset.userDetailsKey || "userDetails";
    
    let localUser = JSON.parse(localStorage.getItem(userDetailsKey)) || {};

    function renderUserProfile() {
        const firstName = localUser?.first_name || localUser?.firstName || '';
        const otherName = localUser?.other_name || localUser?.otherName || '';
        const surname = localUser?.surname || '';
        const fullNameFromParts = [firstName, otherName, surname].filter(Boolean).join(' ').trim();

        const displayName = localUser?.username
            ? localUser.username.charAt(0).toUpperCase() + localUser.username.slice(1)
            : (firstName || 'User');
        const usernameEl = document.getElementById('username');
        if (usernameEl) usernameEl.textContent = `${displayName} 👋`;

        const profileNameEl = document.getElementById('profileDisplayName');
        if (profileNameEl) profileNameEl.textContent = fullNameFromParts || localUser?.fullName || localUser?.name || displayName;

        const ghUser = (localUser?.github_username || localUser?.githubUsername || '').replace(/^@/, '');
        const ghEl = document.getElementById('profileGithubHandle');
        if (ghEl) ghEl.textContent = ghUser ? `@${ghUser}` : '@github-not-set';

        const phone = localUser?.phoneNumber || localUser?.phone_number || '';
        const phoneEl = document.getElementById('profilePhoneText');
        if (phoneEl) {
            if (phone) {
                phoneEl.textContent = `· ${phone}`;
                phoneEl.classList.remove('hidden');
            } else {
                phoneEl.classList.add('hidden');
            }
        }

        const bioEl = document.getElementById('profileBioText');
        if (bioEl) bioEl.textContent = localUser?.bio || 'Add a short developer bio and GitHub username in Edit Profile.';

        const avatarUrl = localUser?.avatar_url || localUser?.avatarUrl || '';
        const avatarImg = document.getElementById('profileAvatarImg');
        const avatarFallback = document.getElementById('profileAvatarFallback');
        if (avatarImg && avatarFallback) {
            if (avatarUrl) {
                avatarImg.src = avatarUrl;
                avatarImg.classList.remove('hidden');
                avatarFallback.classList.add('hidden');
            } else {
                avatarImg.classList.add('hidden');
                avatarFallback.classList.remove('hidden');
                avatarFallback.textContent = (fullNameFromParts || displayName).charAt(0).toUpperCase();
            }
        }
    }
    renderUserProfile();

    // Filter data based on search, productType, and approvalStatus
    function filterData() {
      return products.filter(p => {
        const matchesSearch = !search
            || (p.productName || '').toLowerCase().includes(search.toLowerCase())
            || (p.shortDescription || '').toLowerCase().includes(search.toLowerCase());
        const pType = (p.productType || '').toLowerCase();
        const matchesType = filterType === 'all' || pType === filterType;
        const pApproval = (p.approvalStatus || '').toLowerCase();
        const matchesApproval = filterApproval === 'all'
            || (filterApproval === 'review' ? (pApproval === 'review' || pApproval === 'under review') : pApproval === filterApproval);
        return matchesSearch && matchesType && matchesApproval;
      });
    }
    
    function getCategoryName(nameStr){
        if(!nameStr) return `<span class="lt-dash-muted italic">None</span>`;
        let nameArr = nameStr.split(',');
        
        let catBadges = availableCategories
            .filter(c => nameArr.includes(String(c.ltId)))
            .map(cat => `<span class="lt-dash-chip inline-flex items-center px-2 py-0.5 rounded text-xs font-medium mr-1 mb-1">${cat.categoryName}</span>`)
            .join('');
        return catBadges || `<span class="lt-dash-muted italic">None</span>`;
    }

    function getApprovedBadge(status) {
        const s = status?.toLowerCase();
        if (s === 'approved') return '<span class="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-500 border border-emerald-500/25">Approved</span>';
        if (s === 'review' || s === 'under review') return '<span class="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-amber-500/15 text-amber-500 border border-amber-500/25">Review</span>';
        if (s === 'rejected') return '<span class="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-rose-500/15 text-rose-500 border border-rose-500/25">Rejected</span>';
        return `<span class="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-slate-500/15 lt-dash-muted border border-slate-500/25">${status || 'Unknown'}</span>`;
    }

    function getDesignBadge(status) {
        if(status === 'completed') {
            return `<span class="inline-flex items-center text-xs font-medium text-purple-400"><span class="w-1.5 h-1.5 bg-purple-500 rounded-full mr-1.5"></span>Completed</span>`;
        }
        return `<span class="inline-flex items-center text-xs font-medium text-cyan-500"><span class="w-1.5 h-1.5 bg-cyan-500 rounded-full mr-1.5 animate-pulse"></span>Under Design</span>`;
    }

    function getTypeBadge(type) {
        const t = type?.toLowerCase();
        if(t === 'theme') return '<span class="px-2.5 py-1 rounded-lg text-xs font-medium bg-orange-500/15 text-orange-500 border border-orange-500/25">Theme</span>';
        if(t === 'plugin') return '<span class="px-2.5 py-1 rounded-lg text-xs font-medium bg-pink-500/15 text-pink-500 border border-pink-500/25">Plugin</span>';
        return '<span class="px-2.5 py-1 rounded-lg text-xs font-medium bg-blue-500/15 text-blue-500 border border-blue-500/25">Module</span>';
    }

    function paginateData(data) {
      const start = (page - 1) * entriesPerPage;
      const end = start + entriesPerPage;
      return data.slice(start, end);
    }

    function updateDashboardStats(data) {
        const stats = {
            total: data.length,
            approved: data.filter(p => p.approvalStatus?.toLowerCase() === 'approved').length,
            review: data.filter(p => p.approvalStatus?.toLowerCase() === 'review' || p.approvalStatus?.toLowerCase() === 'under review').length,
            rejected: data.filter(p => p.approvalStatus?.toLowerCase() === 'rejected').length,
            design: data.filter(p => p.productStatus?.toLowerCase() === 'under-design' || p.productStatus?.toLowerCase() === 'under design').length,
            completed: data.filter(p => p.productStatus?.toLowerCase() === 'completed').length,
            views: data.reduce((sum, p) => sum + (Number(p.viewCount ?? p.view_count) || 0), 0),
            downloads: data.reduce((sum, p) => sum + (Number(p.downloadCount ?? p.download_count) || 0), 0),
            stars: data.reduce((sum, p) => sum + (Number(p.githubStars ?? p.github_stars) || 0), 0),
        };

        document.getElementById('stat-total').textContent = stats.total;
        document.getElementById('stat-approved').textContent = stats.approved;
        document.getElementById('stat-review').textContent = stats.review;
        document.getElementById('stat-design').textContent = stats.design;
        document.getElementById('stat-completed').textContent = stats.completed;
        document.getElementById('stat-rejected').textContent = stats.rejected;

        const viewsEl = document.getElementById('stat-views');
        const downloadsEl = document.getElementById('stat-downloads');
        const starsEl = document.getElementById('stat-stars');
        if (viewsEl) viewsEl.textContent = stats.views.toLocaleString();
        if (downloadsEl) downloadsEl.textContent = stats.downloads.toLocaleString();
        if (starsEl) starsEl.textContent = stats.stars.toLocaleString();

        // Contributor Tier Progress
        const count = stats.total;
        let tier = 'Newcomer';
        let nextTarget = 1;
        let nextLabel = 'Builder';
        let pct = 0;

        if (count >= 10) {
            tier = 'Core Architect';
            nextTarget = 10;
            nextLabel = 'Max Tier';
            pct = 100;
        } else if (count >= 6) {
            tier = 'Master Builder';
            nextTarget = 10;
            nextLabel = 'Core Architect';
            pct = Math.round((count / 10) * 100);
        } else if (count >= 3) {
            tier = 'Top Builder';
            nextTarget = 6;
            nextLabel = 'Master Builder';
            pct = Math.round((count / 6) * 100);
        } else if (count >= 1) {
            tier = 'Builder';
            nextTarget = 3;
            nextLabel = 'Verified';
            pct = Math.round((count / 3) * 100);
        }

        const tierBadge = document.getElementById('contributorTierBadge');
        const tierHint = document.getElementById('contributorTierHint');
        const tierProgress = document.getElementById('contributorTierProgress');
        if (tierBadge) tierBadge.innerHTML = `<i class="fas fa-award text-[10px]"></i> ${tier}`;
        if (tierHint) tierHint.textContent = count >= 10 ? `${count} products · Max Tier` : `${count} / ${nextTarget} to ${nextLabel}`;
        if (tierProgress) tierProgress.style.width = `${pct}%`;
    }

    function updateTable() {
      const filtered = filterData();
      const paginated = paginateData(filtered);
      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / entriesPerPage));

      elements.tableBody.innerHTML = '';
      if (paginated.length === 0) {
        elements.tableBody.innerHTML = '<tr><td colspan="8" class="text-center py-10 lt-dash-muted">No Product Found.</td></tr>';
      } else {
        paginated.forEach((s, i) => {
          const tr = document.createElement('tr');
          tr.className = `transition-colors`;
          const note = s.approvalNote || s.approval_note || '';
          const statusLower = (s.approvalStatus || '').toLowerCase();
          const showNote = note && (statusLower === 'rejected' || statusLower === 'review' || statusLower === 'under review');
          const noteTone = statusLower === 'rejected'
            ? 'text-rose-400 bg-rose-500/10 border-rose-500/20'
            : 'text-amber-400 bg-amber-500/10 border-amber-500/20';

          tr.innerHTML = `
            <td class="py-4 px-6 font-medium lt-dash-heading">${(page - 1) * entriesPerPage + i + 1}</td>
            <td class="py-4 px-6">
                <div class="font-semibold lt-dash-heading">${s.productName}</div>
                <div class="text-[11px] lt-dash-muted truncate max-w-[200px] mt-0.5">${s.shortDescription || ''}</div>
            </td>
            <td class="py-4 px-6">${getTypeBadge(s.productType)}</td>
            <td class="py-4 px-6 max-w-[200px]">${getCategoryName(s.categoryJson)}</td>
            <td class="py-4 px-6 lt-dash-muted font-mono text-xs">v${s.supportedCoreVersion || '1.0'}</td>
            <td class="py-4 px-6">
              <div>${getApprovedBadge(s.approvalStatus)}</div>
              ${showNote ? `<div class="mt-1.5 inline-flex items-start gap-1 px-2 py-0.5 rounded-md border text-[11px] max-w-[220px] ${noteTone}" title="${note.replace(/"/g, '&quot;')}"><i class="fas fa-comment-alt mt-0.5 text-[10px]"></i><span class="truncate">${note}</span></div>` : ''}
            </td>
            <td class="py-4 px-6">${getDesignBadge(s.productStatus)}</td>
            <td class="py-4 px-6">
              <div class="flex justify-center gap-2">
                <button aria-label="Sync GitHub" title="Sync GitHub Stats" class="lt-dash-btn-secondary p-1.5 hover:text-cyan-400 border rounded transition shadow-sm cursor-pointer" data-id="${s.ltId}">
                  <i class="fab fa-github"></i>
                </button>
                <button aria-label="Edit" title="Edit Product" class="lt-dash-btn-secondary p-1.5 hover:text-indigo-400 border rounded transition shadow-sm cursor-pointer" data-id="${s.ltId}">
                  <i class="fas fa-edit"></i>
                </button>
                <button aria-label="Delete" title="Delete Product" class="lt-dash-btn-secondary p-1.5 hover:text-rose-400 border rounded transition shadow-sm cursor-pointer" data-id="${s.ltId}">
                  <i class="fas fa-trash-alt"></i>
                </button>
              </div>
            </td>
          `;
          elements.tableBody.appendChild(tr);
        });
      }
      
      updateDashboardStats(products);
      updatePagination(total, totalPages);

      const start = total === 0 ? 0 : (page - 1) * entriesPerPage + 1;
      const end = Math.min(page * entriesPerPage, total);
      elements.tableInfo.textContent = `Showing ${start} to ${end} of ${total} entries`;

      addTableEventListeners();
    }

    function updatePagination(total, totalPages) {
      elements.paginationNav.innerHTML = `
        <button class="lt-dash-btn-secondary px-3 py-1.5 rounded-lg border text-sm font-medium disabled:opacity-50 cursor-pointer" id="prevPageBtn" ${page === 1 ? 'disabled' : ''}>
          <i class="fas fa-chevron-left text-xs"></i>
        </button>
      `;
    
      const maxButtons = 5;
      let startPage, endPage;
    
      if (totalPages <= maxButtons) {
        startPage = 1; endPage = totalPages;
      } else if (page <= 3) {
        startPage = 1; endPage = 5;
      } else if (page >= totalPages - 2) {
        startPage = totalPages - 4; endPage = totalPages;
      } else {
        startPage = page - 2; endPage = page + 2;
      }
    
      for (let i = startPage; i <= endPage; i++) {
        const btn = document.createElement('button');
        btn.className = `px-3 py-1.5 rounded-lg text-sm font-medium border cursor-pointer ${page === i ? 'bg-gradient-to-r from-cyan-500 to-indigo-600 text-white border-transparent shadow-md' : 'lt-dash-btn-secondary'}`;
        btn.textContent = i;
        btn.addEventListener('click', () => { page = i; updateTable(); });
        elements.paginationNav.appendChild(btn);
      }
    
      const nextBtn = document.createElement('button');
      nextBtn.className = `lt-dash-btn-secondary px-3 py-1.5 rounded-lg border text-sm font-medium disabled:opacity-50 cursor-pointer`;
      nextBtn.id = 'nextPageBtn';
      nextBtn.innerHTML = '<i class="fas fa-chevron-right text-xs"></i>';
      nextBtn.disabled = page === totalPages;
      nextBtn.addEventListener('click', () => {
        if (page < totalPages) { page++; updateTable(); }
      });
      elements.paginationNav.appendChild(nextBtn);
    
      document.getElementById('prevPageBtn').addEventListener('click', () => {
        if (page > 1) { page--; updateTable(); }
      });
    }

    function addTableEventListeners() {
      document.querySelectorAll('button[aria-label="Sync GitHub"]').forEach(btn => {
        btn.addEventListener('click', (e) => handleSyncGitHub(e.currentTarget.getAttribute('data-id')));
      });
      document.querySelectorAll('button[aria-label="Edit"]').forEach(btn => {
        btn.addEventListener('click', (e) => handleEdit(e.currentTarget.getAttribute('data-id')));
      });
      document.querySelectorAll('button[aria-label="Delete"]').forEach(btn => {
        btn.addEventListener('click', (e) => handleDelete(e.currentTarget.getAttribute('data-id')));
      });
    }

    async function handleSyncGitHub(ltId) {
        const product = products.find(p => p.ltId == ltId);
        if (!product) return;

        const ghUrl = product.githubUrl || '';
        const match = ghUrl.match(/github\.com\/([^/]+)\/([^/#?]+)/i);
        if (!match) {
            if (typeof Swal !== 'undefined') {
                Swal.fire('No GitHub URL', 'Please add a valid GitHub repository URL to this product first.', 'info');
            }
            return;
        }

        const owner = match[1];
        const repo = match[2].replace(/\.git$/i, '');
        safeLoaderOpen();
        try {
            const resp = await fetch(`https://api.github.com/repos/${owner}/${repo}`);
            if (!resp.ok) throw new Error(`GitHub API responded with ${resp.status}`);
            const repoData = await resp.json();
            product.githubStars = repoData.stargazers_count ?? product.githubStars ?? 0;
            updateDashboardStats(products);
            if (typeof Swal !== 'undefined') {
                Swal.fire('GitHub Synced', `${owner}/${repo}: ${repoData.stargazers_count ?? 0} stars, ${repoData.forks_count ?? 0} forks.`, 'success');
            }
        } catch (err) {
            console.error(err);
            if (typeof Swal !== 'undefined') {
                Swal.fire('Sync Failed', err.message || 'Unable to fetch repository metadata from GitHub.', 'error');
            }
        } finally {
            safeLoaderClose();
        }
    }
    
    function handleEdit(ltId) {
        const product = products.find(q => q.ltId == ltId);
        if (!product) return;
    
        editId = ltId;
        elements.title.innerHTML = `Edit Product: <span class="text-indigo-600">${product.productName}</span>`;
    
        const form = document.getElementById('productForm');
        const fields = ['productName', 'shortDescription', 'githubUrl', 'supportedCoreVersion'];
    
        fields.forEach(field => {
            const input = form.querySelector(`[name="${field}"]`);
            if (input) input.value = product[field] ?? '';
        });
        
        elements.productStatus.value = product.productStatus || 'under-design';
        elements.productTypeSelect.value = product.productType || 'module';
        
        selectedCategories.clear();
        let category = (product.categoryJson || '').split(',');
        category.forEach(cat => { if(cat) toggleCategory(cat, true); });
        
        elements.paymentCategory.value = product.paymentCategory || 'free';
        if(product.paymentCategory === 'paid'){
             elements.productPriceDisplay.classList.remove('hidden');
             elements.productPrice.value = product.productPrice;
        }else{
             elements.productPriceDisplay.classList.add('hidden');
             elements.productPrice.value = '';
        }
        
        try {
            packageState = JSON.parse(product.dependsOn || '[]');
        } catch(e) { packageState = []; }
        
        updatePackagesUI();
        openProfileDrawer();
    }

    function handleDelete(ltId) {
        Swal.fire({
            title: 'Delete Product?',
            text: `This action cannot be undone.`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#e11d48',
            confirmButtonText: 'Yes, delete it'
        }).then(async result => {
            if (result.isConfirmed) {
                try {
                    const res = await window.MD_USER_LOGIN.request(`/products/${ltId}`, {
                        method: 'DELETE',
                        auth: true
                    });
                    console.log(res);
                    
                    if (res.responseCategory == '200') {
                        Swal.fire('Deleted!', 'Product removed successfully.', 'success');
                        products = products.filter(s => +s.ltId !== +ltId);
                        updateTable();
                    } else {
                        Swal.fire('Error', res.responseResult || 'Failed to delete', 'warning');
                    }
                } catch(error) {
                    Swal.fire('Error', error.toString(), 'error');
                }
            }
        }); 
    }

    function initEventListeners() {
        elements.paymentCategory.addEventListener('change', function(e){
            elements.productPriceDisplay.classList.toggle('hidden', e.target.value !== 'paid');
        });
        
        elements.productName?.addEventListener('input', function(e){
            let inputValue = e.target.value.trim();
            let newValue = inputValue.length > 1 ? inputValue.charAt(0).toUpperCase() + inputValue.slice(1) : inputValue;
            e.target.value = newValue.replaceAll(' ', '-');
        });   
        
        document.getElementById('searchInput')?.addEventListener('input', (e) => {
            search = e.target.value; page = 1; updateTable();
        });

        document.getElementById('filterType')?.addEventListener('change', (e) => {
            filterType = e.target.value; page = 1; updateTable();
        });

        document.getElementById('filterApproval')?.addEventListener('change', (e) => {
            filterApproval = e.target.value; page = 1; updateTable();
        });

        document.getElementById('clearFiltersBtn')?.addEventListener('click', () => {
            search = '';
            filterType = 'all';
            filterApproval = 'all';
            const searchEl = document.getElementById('searchInput');
            const typeEl = document.getElementById('filterType');
            const appEl = document.getElementById('filterApproval');
            if (searchEl) searchEl.value = '';
            if (typeEl) typeEl.value = 'all';
            if (appEl) appEl.value = 'all';
            page = 1;
            updateTable();
        });

        // Profile Modal controls (supports either uploaded image or avatar URL + full user fields)
        const profileModal = document.getElementById('profileModal');
        const closeProfileModal = () => profileModal?.classList.add('hidden');
        const avatarFileInput = document.getElementById('profileAvatarFileInput');
        const avatarUrlInput = document.getElementById('profileAvatarInput');
        const clearAvatarBtn = document.getElementById('clearProfileAvatarBtn');
        const avatarPreviewImg = document.getElementById('profileModalAvatarPreview');
        const avatarPreviewFallback = document.getElementById('profileModalAvatarFallback');
        const avatarFileStatus = document.getElementById('profileAvatarFileStatus');
        let uploadedAvatarDataUrl = '';

        function updateModalAvatarPreview(src, label) {
            if (!avatarPreviewImg || !avatarPreviewFallback) return;
            if (src) {
                avatarPreviewImg.src = src;
                avatarPreviewImg.classList.remove('hidden');
                avatarPreviewFallback.classList.add('hidden');
            } else {
                avatarPreviewImg.classList.add('hidden');
                avatarPreviewFallback.classList.remove('hidden');
                avatarPreviewFallback.textContent = (label || 'U').charAt(0).toUpperCase();
            }
        }

        avatarFileInput?.addEventListener('change', (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => {
                uploadedAvatarDataUrl = String(reader.result || '');
                if (avatarUrlInput) avatarUrlInput.value = '';
                clearAvatarBtn?.classList.remove('hidden');
                if (avatarFileStatus) avatarFileStatus.textContent = `Selected: ${file.name}`;
                updateModalAvatarPreview(uploadedAvatarDataUrl, localUser?.username);
            };
            reader.readAsDataURL(file);
        });

        avatarUrlInput?.addEventListener('input', (e) => {
            const url = e.target.value.trim();
            if (url) {
                uploadedAvatarDataUrl = '';
                if (avatarFileInput) avatarFileInput.value = '';
                clearAvatarBtn?.classList.add('hidden');
                if (avatarFileStatus) avatarFileStatus.textContent = 'Using Avatar URL';
            } else if (avatarFileStatus) {
                avatarFileStatus.textContent = 'Use either file upload or Avatar URL below';
            }
            updateModalAvatarPreview(url, localUser?.username);
        });

        clearAvatarBtn?.addEventListener('click', () => {
            uploadedAvatarDataUrl = '';
            if (avatarFileInput) avatarFileInput.value = '';
            if (avatarUrlInput) avatarUrlInput.value = '';
            clearAvatarBtn.classList.add('hidden');
            if (avatarFileStatus) avatarFileStatus.textContent = 'Use either file upload or Avatar URL below';
            updateModalAvatarPreview('', localUser?.username);
        });

        document.getElementById('openProfileModalBtn')?.addEventListener('click', () => {
            const firstEl = document.getElementById('profileFirstNameInput');
            const otherEl = document.getElementById('profileOtherNameInput');
            const surnameEl = document.getElementById('profileSurnameInput');
            const phoneEl = document.getElementById('profilePhoneInput');
            const ghInput = document.getElementById('profileGithubInput');
            const bioInput = document.getElementById('profileBioInput');

            if (firstEl) firstEl.value = localUser?.first_name || localUser?.firstName || '';
            if (otherEl) otherEl.value = localUser?.other_name || localUser?.otherName || '';
            if (surnameEl) surnameEl.value = localUser?.surname || '';
            if (phoneEl) phoneEl.value = localUser?.phoneNumber || localUser?.phone_number || '';
            if (ghInput) ghInput.value = (localUser?.github_username || localUser?.githubUsername || '').replace(/^@/, '');
            if (bioInput) bioInput.value = localUser?.bio || '';

            const existingAvatar = localUser?.avatar_url || localUser?.avatarUrl || '';
            uploadedAvatarDataUrl = existingAvatar.startsWith('data:') ? existingAvatar : '';
            if (avatarUrlInput) avatarUrlInput.value = existingAvatar.startsWith('data:') ? '' : existingAvatar;
            if (avatarFileInput) avatarFileInput.value = '';
            clearAvatarBtn?.classList.toggle('hidden', !existingAvatar);
            if (avatarFileStatus) avatarFileStatus.textContent = 'Use either file upload or Avatar URL below';
            updateModalAvatarPreview(existingAvatar, localUser?.first_name || localUser?.username);

            profileModal?.classList.remove('hidden');
        });

        document.getElementById('closeProfileModalBtn')?.addEventListener('click', closeProfileModal);
        document.getElementById('cancelProfileModalBtn')?.addEventListener('click', closeProfileModal);

        document.getElementById('profileForm')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const first_name = (document.getElementById('profileFirstNameInput')?.value || '').trim();
            const other_name = (document.getElementById('profileOtherNameInput')?.value || '').trim();
            const surname = (document.getElementById('profileSurnameInput')?.value || '').trim();
            const phoneNumber = (document.getElementById('profilePhoneInput')?.value || '').trim();
            const github_username = (document.getElementById('profileGithubInput')?.value || '').trim().replace(/^@/, '');
            const urlAvatar = (avatarUrlInput?.value || '').trim();
            const avatar_url = uploadedAvatarDataUrl || urlAvatar || '';
            const bio = (document.getElementById('profileBioInput')?.value || '').trim();

            const profilePayload = {
                first_name,
                other_name,
                surname,
                phoneNumber,
                github_username,
                avatar_url,
                bio
            };

            localUser = { ...localUser, ...profilePayload };
            localStorage.setItem(userDetailsKey, JSON.stringify(localUser));
            renderUserProfile();
            closeProfileModal();

            const { baseUrl } = window.MD_USER_LOGIN.getConfig();
            const userId = localUser?.ltId;
            let synced = true;
            if (baseUrl && userId) {
                try {
                    const syncRes = await window.MD_USER_LOGIN.request(`/users/${userId}`, {
                        method: 'PATCH',
                        auth: true,
                        body: profilePayload
                    });
                    if (syncRes && syncRes.responseCategory !== undefined && String(syncRes.responseCategory) !== '200') {
                        synced = false;
                        if (typeof Swal !== 'undefined') {
                            Swal.fire('Warning', syncRes.responseResult || 'Profile saved locally, but server sync failed.', 'warning');
                        }
                    }
                } catch (err) {
                    synced = false;
                    console.warn('Profile API sync skipped or unavailable:', err);
                    if (typeof Swal !== 'undefined') {
                        Swal.fire('Warning', 'Profile saved locally, but unable to sync with server.', 'warning');
                    }
                }
            }

            if (synced && typeof Swal !== 'undefined') {
                Swal.fire('Profile Updated', 'Your user profile has been saved.', 'success');
            }
        });

        // Change Password Modal controls
        const passwordModal = document.getElementById('passwordModal');
        const passwordForm = document.getElementById('passwordForm');
        const closePasswordModal = () => {
            passwordModal?.classList.add('hidden');
            passwordForm?.reset();
        };

        document.getElementById('openPasswordModalBtn')?.addEventListener('click', () => {
            passwordForm?.reset();
            passwordModal?.classList.remove('hidden');
        });
        document.getElementById('closePasswordModalBtn')?.addEventListener('click', closePasswordModal);
        document.getElementById('cancelPasswordModalBtn')?.addEventListener('click', closePasswordModal);

        passwordForm?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const currentPass = document.getElementById('currentPasswordInput')?.value || '';
            const newPass = document.getElementById('newPasswordInput')?.value || '';
            const confirmPass = document.getElementById('confirmPasswordInput')?.value || '';

            if (!currentPass || !newPass || !confirmPass) {
                if (typeof Swal !== 'undefined') Swal.fire('Notice', 'All password fields are required.', 'warning');
                return;
            }
            if (newPass.length < 8) {
                if (typeof Swal !== 'undefined') Swal.fire('Notice', 'New password must be at least 8 characters long.', 'warning');
                return;
            }
            if (newPass !== confirmPass) {
                if (typeof Swal !== 'undefined') Swal.fire('Mismatch', 'New password and confirm password do not match.', 'warning');
                return;
            }
            if (currentPass === newPass) {
                if (typeof Swal !== 'undefined') Swal.fire('Notice', 'New password must be different from your current password.', 'warning');
                return;
            }

            const userId = localUser?.ltId || '';
            if (!userId) {
                if (typeof Swal !== 'undefined') Swal.fire('Notice', 'You must be signed in to change your password.', 'warning');
                return;
            }

            const payload = {
                currentPassword: currentPass,
                password: newPass,
                confirm: confirmPass
            };

            safeLoaderOpen();
            try {
                const res = await window.MD_USER_LOGIN.request(`/users/${userId}/change-password`, {
                    method: 'PATCH',
                    auth: true,
                    body: payload
                });
                if (res && (res.responseCategory == 200 || res.status === true)) {
                    closePasswordModal();
                    if (typeof Swal !== 'undefined') {
                        Swal.fire('Password Changed', res.responseResult || res.message || 'Your password has been updated.', 'success');
                    }
                } else {
                    if (typeof Swal !== 'undefined') {
                        Swal.fire('Error', res?.responseResult || res?.message || 'Unable to change password.', 'warning');
                    }
                }
            } catch (err) {
                console.error(err);
                if (typeof Swal !== 'undefined') {
                    Swal.fire('Error', err.message || 'Network error while changing password.', 'error');
                }
            } finally {
                safeLoaderClose();
            }
        });

        document.getElementById('entriesPerPageSelect')?.addEventListener('change', (e) => {
            entriesPerPage = parseInt(e.target.value); page = 1; updateTable();
        });

        document.getElementById('toggleFiltersBtn')?.addEventListener('click', () => {
            showFilters = !showFilters;
            elements.filterBar.classList.toggle('hidden', !showFilters);
        });

        document.getElementById('addProductBtn').addEventListener('click', () => {
            editId = null;
            elements.title.innerHTML = 'New Product';
            openProfileDrawer();
        });

        document.getElementById('closeDrawerBtn')?.addEventListener('click', closeProfileDrawer);
        document.getElementById('cancelBtn')?.addEventListener('click', closeProfileDrawer);
        elements.submitBtn?.addEventListener('click', handleFormSubmit);
    }

    function openProfileDrawer() {
      elements.drawer.classList.remove('hidden');
      elements.githubToken.value = '';
    }

    function closeProfileDrawer() {
      elements.drawer.classList.add('hidden');
      document.getElementById('productForm').reset();
      elements.productTypeSelect.value = 'module';
      elements.paymentCategory.dispatchEvent(new Event('change'));
      
      selectedCategories.clear();
      updateUI(); // Resets custom select
      
      editId = null;
      packageState = [];
      updatePackagesUI();
    }
    
    function updatePackagesUI() {
        // Placeholder for advanced package logic based on user's old script
        const c = document.getElementById('packagesUIContainer');
        if(c) c.innerHTML = `Loaded ${packageState.length} dependencies.`;
    }

    async function handleFormSubmit(e) {
      e.preventDefault();
      
      let formData = new FormData(document.getElementById('productForm'));
      if(!formData.get('productName')?.trim()){
        Swal.fire('Notice', 'Product Name is required', 'warning');
        return;
      }
      
      let category = formData.getAll('categoryJson[]').join(",");
      formData.delete('categoryJson[]');
      formData.set('categoryJson', category);
      
      // Handle dependsOn
      formData.set('dependsOn', JSON.stringify(packageState));
      
      if (editId) {
          const formEdit = Object.fromEntries(formData.entries());
          Swal.fire({
              title: 'Update Product?',
              icon: 'question',
              showCancelButton: true,
              confirmButtonText: 'Yes, Update'
          }).then(async result => {
              if (result.isConfirmed) {
                  elements.submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Saving...';
                  try {
                      const res = await window.MD_USER_LOGIN.request(`/products/${editId}`, {
                          method: 'PATCH',
                          auth: true,
                          body: formEdit
                      });
                      if(res.responseCategory == 200){
                          products = products.map(s => +s.ltId === +editId ? { ...s, ...res.responseData } : s);
                          Swal.fire('Success', 'Updated Successfully', 'success').then(() => {
                              elements.submitBtn.textContent = 'Save Product';
                              updateTable(); closeProfileDrawer();
                          });
                      } else {
                          Swal.fire('Error', res.responseResult, 'warning');
                          elements.submitBtn.textContent = 'Save Product';
                      }
                  } catch(error) {
                      Swal.fire('Error', error.toString(), 'error');
                      elements.submitBtn.textContent = 'Save Product';
                  }
              }
          });
      } else {
          Swal.fire({
              title: 'Add Product?',
              icon: 'question',
              showCancelButton: true,
              confirmButtonText: 'Yes, Add'
          }).then(async result => {
              if (result.isConfirmed) {
                  elements.submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Saving...';
                  try {
                      const res = await window.MD_USER_LOGIN.request('/products', {
                          method: 'POST',
                          auth: true,
                          body: formData
                      });
                      if(res.responseCategory == 200){
                          products = [res.responseData, ...products];
                          Swal.fire('Success', 'Product Added', 'success').then(() => {
                              elements.submitBtn.textContent = 'Save Product';
                              updateTable(); closeProfileDrawer();
                          });
                      } else {
                          Swal.fire('Error', res.responseResult, 'warning');
                          elements.submitBtn.textContent = 'Save Product';
                      }
                  } catch (error) {
                      Swal.fire('Error', 'Network error occurred', 'error');
                      elements.submitBtn.textContent = 'Save Product';
                  }
              }
          }); 
      }
    }

    function initCategorySelect() {
        optionsContainer.innerHTML = '';
        hiddenSelect.innerHTML = '';
        
        availableCategories.forEach(category => {
            const optionEl = document.createElement('label');
            optionEl.className = "lt-dash-dropdown-option flex items-center gap-3 px-4 py-2.5 cursor-pointer transition-colors group";
            optionEl.innerHTML = `
                <div class="lt-dash-checkbox-box relative flex items-center justify-center w-5 h-5 border rounded group-hover:border-cyan-400 transition-colors">
                    <input type="checkbox" value="${category.ltId}" class="sr-only category-checkbox">
                    <svg class="w-3.5 h-3.5 text-cyan-500 opacity-0 transition-opacity check-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="3">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                </div>
                <span class="lt-dash-heading text-sm font-medium">${category.categoryName}</span>
            `;
            optionsContainer.appendChild(optionEl);

            const nativeOption = document.createElement('option');
            nativeOption.value = category.ltId;
            nativeOption.text = category.categoryName;
            hiddenSelect.appendChild(nativeOption);

            const checkbox = optionEl.querySelector('input');
            checkbox.addEventListener('change', (e) => toggleCategory(category.ltId, e.target.checked));
        });
    }

    function toggleCategory(category, isSelected) {
        if (isSelected) {
            selectedCategories.add(parseInt(category));
        } else {
            selectedCategories.delete(parseInt(category));
        }
        updateUI();
    }

    function updateUI() {
        tagsContainer.innerHTML = '';
        placeholder.style.display = selectedCategories.size > 0 ? 'none' : 'block';

        availableCategories.forEach(category => {
            const isSelected = selectedCategories.has(category.ltId);
            
            const nativeOpt = hiddenSelect.querySelector(`option[value="${category.ltId}"]`);
            if (nativeOpt) nativeOpt.selected = isSelected;

            const checkbox = optionsContainer.querySelector(`input[value="${category.ltId}"]`);
            if (checkbox) {
                checkbox.checked = isSelected;
                const checkIcon = checkbox.nextElementSibling;
                const box = checkbox.parentElement;
                
                if (isSelected) {
                    checkIcon.classList.remove('opacity-0');
                    box.classList.add('border-cyan-500', 'bg-cyan-500/15');
                } else {
                    checkIcon.classList.add('opacity-0');
                    box.classList.remove('border-cyan-500', 'bg-cyan-500/15');
                }
            }

            if (isSelected) {
                const tag = document.createElement('span');
                tag.className = "lt-dash-chip inline-flex items-center gap-1.5 rounded-lg pl-2.5 pr-1.5 py-1 text-xs font-semibold";
                tag.innerHTML = `
                    ${category.categoryName}
                    <button type="button" class="flex h-4 w-4 items-center justify-center rounded-md hover:bg-cyan-500/20 transition-colors cursor-pointer">
                        <svg class="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                `;
                tagsContainer.appendChild(tag);
                tag.querySelector('button').addEventListener('click', (e) => {
                    e.stopPropagation();
                    toggleCategory(category.ltId, false);
                });
            }
        });
    }

    function toggleDropdown() {
        const isHidden = dropdownMenu.classList.contains('hidden');
        if (isHidden) {
            dropdownMenu.classList.remove('hidden');
            setTimeout(() => {
                dropdownMenu.classList.remove('scale-95', 'opacity-0');
                dropdownMenu.classList.add('scale-100', 'opacity-100');
            }, 10);
            selectBox.classList.add('ring-2', 'ring-indigo-500/20', 'border-indigo-500');
        } else {
            closeDropdown();
        }
    }

    function closeDropdown() {
        dropdownMenu.classList.remove('scale-100', 'opacity-100');
        dropdownMenu.classList.add('scale-95', 'opacity-0');
        selectBox.classList.remove('ring-2', 'ring-indigo-500/20', 'border-indigo-500');
        setTimeout(() => dropdownMenu.classList.add('hidden'), 150);
    }

    selectBox.addEventListener('click', toggleDropdown);
    document.addEventListener('click', (e) => {
        if (!container.contains(e.target)) closeDropdown();
    });


    async function onLoad() {
        safeLoaderOpen();
        
        try {
            const userId = localUser?.ltId || '';
            let [productsData, categoryData] = [null, null];

            if (userId) {
                [productsData, categoryData] = await Promise.all([
                    window.MD_USER_LOGIN.request(`/products/${userId}/users`, { auth: true, checkOk: true }),
                    window.MD_USER_LOGIN.request('/products/categories?status=active', { auth: true, checkOk: true })
                ]);
            }

            if (productsData && categoryData) {
                availableCategories = categoryData.responseData || [];
                products = Array.isArray(productsData.responseData) ? productsData.responseData : [];
            } else {
                // Fallback for visual demonstration when API isn't live
                availableCategories = [{ltId: 1, categoryName: "E-Commerce"}, {ltId: 2, categoryName: "Blog"}, {ltId: 3, categoryName: "Utilities"}];
                products = [
                   { ltId: 1, productName: "MdCommerce", productType: "module", categoryJson: "1", supportedCoreVersion: "2.1", approvalStatus: "approved", productStatus: "completed", paymentCategory: "paid", productPrice: "29.99" },
                   { ltId: 2, productName: "ThemeBlog", productType: "theme", categoryJson: "2", supportedCoreVersion: "1.0", approvalStatus: "review", productStatus: "under-design", paymentCategory: "free" }
                ];
                console.warn('API connection failed or variables missing. Loading placeholder data.');
            }
            
            initCategorySelect();
            initEventListeners();
            updateTable();

        } catch(error) {
            console.error(error);
        } finally {
            safeLoaderClose(); 
        }
    }

    onLoad();
}); 
