(function() {
    'use strict';

    // ==================== 配置 ====================
    const CONFIG = {
        STORAGE_KEY: 'campus_swap_items_v2',
        DUPLICATE_CHECK_INTERVAL: 30000,
        MAX_ITEMS: 100
    };

    // ==================== 工具函数 ====================
    const Utils = {
        escapeHtml(text) {
            if (!text) return '';
            const div = document.createElement('div');
            div.textContent = text;
            return div.innerHTML;
        },

        formatDate(timestamp) {
            const date = new Date(timestamp);
            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const day = String(date.getDate()).padStart(2, '0');
            const hour = String(date.getHours()).padStart(2, '0');
            const minute = String(date.getMinutes()).padStart(2, '0');
            return `${year}-${month}-${day} ${hour}:${minute}`;
        },

        generateId() {
            return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
        },

        debounce(fn, delay) {
            let timer = null;
            return function(...args) {
                clearTimeout(timer);
                timer = setTimeout(() => fn.apply(this, args), delay);
            };
        }
    };

    // ==================== 数据管理模块 ====================
    const DataManager = {
        _lastSubmitTime: 0,
        _lastSubmitData: null,

        getAllItems() {
            try {
                const items = localStorage.getItem(CONFIG.STORAGE_KEY);
                return items ? JSON.parse(items) : [];
            } catch (e) {
                console.error('读取本地存储失败:', e);
                return [];
            }
        },

        saveItems(items) {
            try {
                if (items.length > CONFIG.MAX_ITEMS) {
                    items = items.slice(0, CONFIG.MAX_ITEMS);
                }
                localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(items));
                return true;
            } catch (e) {
                console.error('保存到本地存储失败:', e);
                Toast.show('保存失败，存储空间已满', 'error');
                return false;
            }
        },

        addItem(item) {
            const items = this.getAllItems();
            items.unshift(item);
            return this.saveItems(items);
        },

        deleteItem(id) {
            const items = this.getAllItems();
            const filteredItems = items.filter(item => item.id !== id);
            return this.saveItems(filteredItems);
        },

        clearAllItems() {
            try {
                localStorage.removeItem(CONFIG.STORAGE_KEY);
                return true;
            } catch (e) {
                console.error('清除数据失败:', e);
                return false;
            }
        },

        checkDuplicate(formData) {
            const now = Date.now();
            
            if (now - this._lastSubmitTime > CONFIG.DUPLICATE_CHECK_INTERVAL) {
                this._lastSubmitTime = now;
                this._lastSubmitData = { ...formData };
                return false;
            }

            if (!this._lastSubmitData) {
                this._lastSubmitTime = now;
                this._lastSubmitData = { ...formData };
                return false;
            }

            const isDuplicate = 
                this._lastSubmitData.name === formData.name &&
                this._lastSubmitData.description === formData.description &&
                this._lastSubmitData.location === formData.location &&
                this._lastSubmitData.contact === formData.contact;

            if (isDuplicate) {
                return true;
            }

            this._lastSubmitTime = now;
            this._lastSubmitData = { ...formData };
            return false;
        }
    };

    // ==================== Toast 提示模块 ====================
    const Toast = {
        container: null,

        init() {
            this.container = document.createElement('div');
            this.container.style.cssText = `
                position: fixed;
                top: 20px;
                right: 20px;
                z-index: 10000;
                display: flex;
                flex-direction: column;
                gap: 10px;
            `;
            document.body.appendChild(this.container);
        },

        show(message, type = 'success') {
            if (!this.container) {
                this.init();
            }

            const bgColor = type === 'success' ? '#10b981' : 
                           type === 'error' ? '#ef4444' : '#f59e0b';
            
            const toast = document.createElement('div');
            toast.style.cssText = `
                padding: 12px 20px;
                background: ${bgColor};
                color: white;
                border-radius: 8px;
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
                font-size: 0.9rem;
                font-weight: 500;
                animation: toastIn 0.3s ease-out;
                max-width: 300px;
                word-wrap: break-word;
            `;
            toast.textContent = message;
            
            this.container.appendChild(toast);

            setTimeout(() => {
                toast.style.opacity = '0';
                toast.style.transform = 'translateX(20px)';
                toast.style.transition = 'all 0.3s ease';
                setTimeout(() => {
                    if (toast.parentNode) {
                        toast.parentNode.removeChild(toast);
                    }
                }, 300);
            }, 2500);
        }
    };

    // 添加CSS动画
    const style = document.createElement('style');
    style.textContent = `
        @keyframes toastIn {
            from { opacity: 0; transform: translateX(100%); }
            to { opacity: 1; transform: translateX(0); }
        }
    `;
    document.head.appendChild(style);

    // ==================== 渲染模块 ====================
    const Renderer = {
        _categoryClassMap: {
            '电子产品': 'category-电子产品',
            '生活用品': 'category-生活用品',
            '学习用品': 'category-学习用品',
            '体育用品': 'category-体育用品',
            '服饰配饰': 'category-服饰配饰',
            '其他': 'category-其他'
        },

        getCategoryClass(category) {
            return this._categoryClassMap[category] || 'category-其他';
        },

        renderItemCard(item) {
            const categoryClass = this.getCategoryClass(item.category);
            const formattedDate = Utils.formatDate(item.createdAt);
            const priceHtml = item.price ? 
                `<div class="item-price">💱 ${Utils.escapeHtml(item.price)}</div>` : '';

            return `
                <div class="item-card" data-id="${item.id}">
                    <div class="item-header">
                        <span class="item-name">${Utils.escapeHtml(item.name)}</span>
                        <span class="category-badge ${categoryClass}">${Utils.escapeHtml(item.category)}</span>
                    </div>
                    <div class="item-meta">
                        <span class="item-location">📍 ${Utils.escapeHtml(item.location)}</span>
                        ${priceHtml}
                    </div>
                    <div class="item-description">${Utils.escapeHtml(item.description)}</div>
                    <div class="item-contact">
                        <span>📞</span> ${Utils.escapeHtml(item.contact)}
                    </div>
                    <div class="item-footer">
                        <span class="item-date">${formattedDate}</span>
                        <button class="delete-btn" data-id="${item.id}">删除</button>
                    </div>
                </div>
            `;
        },

        renderEmptyState() {
            return `
                <div class="empty-state">
                    <div class="empty-icon">📦</div>
                    <p class="empty-title">暂无闲置物品</p>
                    <p class="empty-desc">快来发布第一个吧！</p>
                </div>
            `;
        },

        renderItems(items) {
            const itemsList = document.getElementById('itemsList');
            const countEl = document.getElementById('itemCount');
            
            if (!itemsList) return;

            if (countEl) {
                countEl.textContent = `共 ${items.length} 件`;
            }

            if (items.length === 0) {
                itemsList.innerHTML = this.renderEmptyState();
                return;
            }

            itemsList.innerHTML = items.map(item => this.renderItemCard(item)).join('');
            this.bindDeleteEvents();
        },

        bindDeleteEvents() {
            const itemsList = document.getElementById('itemsList');
            if (!itemsList) return;

            itemsList.addEventListener('click', (e) => {
                if (e.target.classList.contains('delete-btn')) {
                    const id = e.target.dataset.id;
                    if (id) {
                        this.handleDelete(id, e.target);
                    }
                }
            });
        },

        handleDelete(id, button) {
            const card = button.closest('.item-card');
            if (!card) return;

            const confirmDiv = document.createElement('div');
            confirmDiv.className = 'delete-confirm';
            confirmDiv.innerHTML = `
                <span>确定删除？</span>
                <button class="confirm-yes">确定</button>
                <button class="confirm-no">取消</button>
            `;

            const footer = card.querySelector('.item-footer');
            footer.style.display = 'none';
            card.appendChild(confirmDiv);

            confirmDiv.querySelector('.confirm-yes').onclick = () => {
                DataManager.deleteItem(id);
                card.style.transition = 'all 0.3s ease';
                card.style.opacity = '0';
                card.style.transform = 'translateX(100px)';
                setTimeout(() => {
                    App.filterAndRenderItems();
                    Toast.show('已删除');
                }, 300);
            };

            confirmDiv.querySelector('.confirm-no').onclick = () => {
                confirmDiv.remove();
                footer.style.display = 'flex';
            };
        }
    };

    // ==================== 主应用模块 ====================
    const App = {
        _isSubmitting: false,

        init() {
            this.bindEvents();
            this.filterAndRenderItems();
        },

        bindEvents() {
            const form = document.getElementById('publishForm');
            if (form) {
                form.addEventListener('submit', (e) => this.handleFormSubmit(e));
            }

            const filterCategory = document.getElementById('filterCategory');
            const searchKeyword = document.getElementById('searchKeyword');

            if (filterCategory) {
                filterCategory.addEventListener('change', () => this.filterAndRenderItems());
            }

            if (searchKeyword) {
                const debouncedFilter = Utils.debounce(() => this.filterAndRenderItems(), 300);
                searchKeyword.addEventListener('input', debouncedFilter);
            }

            const refreshBtn = document.getElementById('refreshBtn');
            if (refreshBtn) {
                refreshBtn.addEventListener('click', () => {
                    this.filterAndRenderItems();
                    Toast.show('已刷新');
                });
            }

            document.addEventListener('visibilitychange', () => {
                if (!document.hidden) {
                    this.filterAndRenderItems();
                }
            });
        },

        handleFormSubmit(e) {
            e.preventDefault();

            if (this._isSubmitting) {
                Toast.show('请稍候，正在处理...', 'warning');
                return;
            }

            const name = (document.getElementById('itemName')?.value || '').trim();
            const category = document.getElementById('itemCategory')?.value || '';
            const location = (document.getElementById('itemLocation')?.value || '').trim();
            const price = (document.getElementById('itemPrice')?.value || '').trim();
            const description = (document.getElementById('itemDescription')?.value || '').trim();
            const contact = (document.getElementById('contactInfo')?.value || '').trim();

            if (!name || !category || !location || !description || !contact) {
                Toast.show('请填写所有必填项！', 'warning');
                return;
            }

            const formData = { name, category, location, price, description, contact };

            if (DataManager.checkDuplicate(formData)) {
                Toast.show('请勿重复提交相同内容', 'warning');
                return;
            }

            this._isSubmitting = true;

            const item = {
                id: Utils.generateId(),
                ...formData,
                createdAt: Date.now()
            };

            const success = DataManager.addItem(item);
            
            if (success) {
                e.target.reset();
                this.filterAndRenderItems();
                Toast.show('发布成功！');

                if (window.innerWidth <= 768) {
                    const itemsList = document.getElementById('itemsList');
                    if (itemsList) {
                        itemsList.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }
                }
            }

            this._isSubmitting = false;
        },

        filterAndRenderItems() {
            let items = DataManager.getAllItems();
            
            const filterCategory = document.getElementById('filterCategory');
            const searchKeyword = document.getElementById('searchKeyword');

            const selectedCategory = filterCategory?.value || '';
            const keyword = (searchKeyword?.value || '').toLowerCase().trim();

            if (selectedCategory) {
                items = items.filter(item => item.category === selectedCategory);
            }

            if (keyword) {
                items = items.filter(item => {
                    const name = (item.name || '').toLowerCase();
                    const description = (item.description || '').toLowerCase();
                    const location = (item.location || '').toLowerCase();
                    return name.includes(keyword) || 
                           description.includes(keyword) || 
                           location.includes(keyword);
                });
            }

            Renderer.renderItems(items);
        }
    };

    // ==================== 初始化 ====================
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => App.init());
    } else {
        App.init();
    }

    window.App = App;
    window.DataManager = DataManager;

})();
