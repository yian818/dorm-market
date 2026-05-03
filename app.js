(function() {
    'use strict';

    // ==================== 数据管理模块 ====================
    const DataManager = {
        STORAGE_KEY: 'campus_swap_items_v1',

        getAllItems() {
            try {
                const items = localStorage.getItem(this.STORAGE_KEY);
                return items ? JSON.parse(items) : [];
            } catch (e) {
                console.error('读取本地存储失败:', e);
                return [];
            }
        },

        saveItems(items) {
            try {
                localStorage.setItem(this.STORAGE_KEY, JSON.stringify(items));
                return true;
            } catch (e) {
                console.error('保存到本地存储失败:', e);
                Toast.show('保存失败，请检查浏览器存储权限', 'error');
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

        generateId() {
            return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
        },

        formatDate(timestamp) {
            const date = new Date(timestamp);
            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const day = String(date.getDate()).padStart(2, '0');
            const hour = String(date.getHours()).padStart(2, '0');
            const minute = String(date.getMinutes()).padStart(2, '0');
            return `${year}-${month}-${day} ${hour}:${minute}`;
        }
    };

    // ==================== Toast 提示模块 ====================
    const Toast = {
        container: null,

        init() {
            this.container = document.createElement('div');
            this.container.id = 'toast-container';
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

            const toast = document.createElement('div');
            toast.className = `toast ${type}`;
            
            const bgColor = type === 'success' ? '#10b981' : 
                           type === 'error' ? '#ef4444' : '#f59e0b';
            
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
                toast.style.animation = 'toastOut 0.3s ease-in forwards';
                setTimeout(() => {
                    if (toast.parentNode) {
                        toast.parentNode.removeChild(toast);
                    }
                }, 300);
            }, 3000);
        }
    };

    // 添加CSS动画
    const style = document.createElement('style');
    style.textContent = `
        @keyframes toastIn {
            from {
                opacity: 0;
                transform: translateX(100%);
            }
            to {
                opacity: 1;
                transform: translateX(0);
            }
        }
        @keyframes toastOut {
            from {
                opacity: 1;
                transform: translateX(0);
            }
            to {
                opacity: 0;
                transform: translateX(100%);
            }
        }
    `;
    document.head.appendChild(style);

    // ==================== 渲染模块 ====================
    const Renderer = {
        getCategoryClass(category) {
            const classMap = {
                '电子产品': 'category-电子产品',
                '生活用品': 'category-生活用品',
                '学习用品': 'category-学习用品',
                '体育用品': 'category-体育用品',
                '服饰配饰': 'category-服饰配饰',
                '其他': 'category-其他'
            };
            return classMap[category] || 'category-其他';
        },

        escapeHtml(text) {
            if (!text) return '';
            const div = document.createElement('div');
            div.textContent = text;
            return div.innerHTML;
        },

        renderItemCard(item) {
            const categoryClass = this.getCategoryClass(item.category);
            const formattedDate = DataManager.formatDate(item.createdAt);
            const priceHtml = item.price ? 
                `<div class="item-price">💱 ${this.escapeHtml(item.price)}</div>` : '';

            return `
                <div class="item-card" data-id="${item.id}">
                    <div class="item-header">
                        <h3 class="item-name">${this.escapeHtml(item.name)}</h3>
                        <span class="category-badge ${categoryClass}">${this.escapeHtml(item.category)}</span>
                    </div>
                    <div class="item-meta">
                        <div class="item-location">${this.escapeHtml(item.location)}</div>
                        ${priceHtml}
                    </div>
                    <div class="item-description">${this.escapeHtml(item.description)}</div>
                    <div class="item-contact">
                        <strong>📞 联系方式：</strong>${this.escapeHtml(item.contact)}
                    </div>
                    <div class="item-footer">
                        <span class="item-date">📅 ${formattedDate}</span>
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
                    <p class="empty-desc">快来发布第一个闲置物品吧！</p>
                </div>
            `;
        },

        renderItems(items) {
            const itemsList = document.getElementById('itemsList');
            
            if (!itemsList) {
                console.error('找不到itemsList元素');
                return;
            }

            // 更新物品数量统计
            this.updateItemCount(items.length);

            if (items.length === 0) {
                itemsList.innerHTML = this.renderEmptyState();
                return;
            }

            itemsList.innerHTML = items.map(item => this.renderItemCard(item)).join('');
            this.bindDeleteEvents();
        },

        updateItemCount(count) {
            const countElement = document.getElementById('itemCount');
            if (countElement) {
                countElement.textContent = `共 ${count} 件物品`;
            }
        },

        bindDeleteEvents() {
            const deleteButtons = document.querySelectorAll('.delete-btn');
            deleteButtons.forEach(button => {
                button.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const id = e.target.dataset.id;
                    if (confirm('确定要删除这条闲置物品信息吗？')) {
                        DataManager.deleteItem(id);
                        App.filterAndRenderItems();
                        Toast.show('删除成功');
                    }
                });
            });
        }
    };

    // ==================== 主应用模块 ====================
    const App = {
        init() {
            console.log('应用初始化中...');
            this.bindEvents();
            this.filterAndRenderItems();
            console.log('应用初始化完成');
        },

        bindEvents() {
            // 表单提交事件
            const form = document.getElementById('publishForm');
            if (form) {
                form.addEventListener('submit', (e) => this.handleFormSubmit(e));
            } else {
                console.error('找不到publishForm表单');
            }

            // 筛选事件
            const filterCategory = document.getElementById('filterCategory');
            const searchKeyword = document.getElementById('searchKeyword');

            if (filterCategory) {
                filterCategory.addEventListener('change', () => this.filterAndRenderItems());
            }

            if (searchKeyword) {
                searchKeyword.addEventListener('input', () => this.filterAndRenderItems());
            }

            // 刷新按钮
            const refreshBtn = document.getElementById('refreshBtn');
            if (refreshBtn) {
                refreshBtn.addEventListener('click', () => {
                    this.filterAndRenderItems();
                    Toast.show('已刷新');
                });
            }

            // 页面可见性变化时重新渲染（确保数据同步）
            document.addEventListener('visibilitychange', () => {
                if (!document.hidden) {
                    this.filterAndRenderItems();
                }
            });
        },

        handleFormSubmit(e) {
            e.preventDefault();

            const nameEl = document.getElementById('itemName');
            const categoryEl = document.getElementById('itemCategory');
            const locationEl = document.getElementById('itemLocation');
            const priceEl = document.getElementById('itemPrice');
            const descriptionEl = document.getElementById('itemDescription');
            const contactEl = document.getElementById('contactInfo');

            // 验证必填字段
            const name = nameEl ? nameEl.value.trim() : '';
            const category = categoryEl ? categoryEl.value : '';
            const location = locationEl ? locationEl.value.trim() : '';
            const price = priceEl ? priceEl.value.trim() : '';
            const description = descriptionEl ? descriptionEl.value.trim() : '';
            const contact = contactEl ? contactEl.value.trim() : '';

            if (!name || !category || !location || !description || !contact) {
                Toast.show('请填写所有必填项！', 'warning');
                return;
            }

            const formData = {
                id: DataManager.generateId(),
                name: name,
                category: category,
                location: location,
                price: price,
                description: description,
                contact: contact,
                createdAt: Date.now()
            };

            console.log('准备保存物品:', formData);

            // 保存数据
            const success = DataManager.addItem(formData);
            
            if (success) {
                // 重置表单
                e.target.reset();

                // 重新渲染列表
                this.filterAndRenderItems();

                // 显示成功提示
                Toast.show('物品发布成功！');

                // 滚动到列表区域（移动端）
                const itemsList = document.getElementById('itemsList');
                if (itemsList && window.innerWidth <= 768) {
                    itemsList.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }

                console.log('物品保存成功');
            }
        },

        filterAndRenderItems() {
            console.log('开始筛选和渲染物品...');
            
            let items = DataManager.getAllItems();
            console.log('从本地存储获取到', items.length, '个物品');
            
            const filterCategory = document.getElementById('filterCategory');
            const searchKeyword = document.getElementById('searchKeyword');

            const selectedCategory = filterCategory ? filterCategory.value : '';
            const keyword = searchKeyword ? searchKeyword.value.toLowerCase().trim() : '';

            console.log('筛选条件 - 品类:', selectedCategory, '关键词:', keyword);

            // 按品类筛选
            if (selectedCategory) {
                items = items.filter(item => item.category === selectedCategory);
                console.log('按品类筛选后剩余:', items.length);
            }

            // 按关键词搜索
            if (keyword) {
                items = items.filter(item => {
                    const name = (item.name || '').toLowerCase();
                    const description = (item.description || '').toLowerCase();
                    const location = (item.location || '').toLowerCase();
                    return name.includes(keyword) || 
                           description.includes(keyword) || 
                           location.includes(keyword);
                });
                console.log('按关键词筛选后剩余:', items.length);
            }

            // 渲染筛选后的结果
            Renderer.renderItems(items);
        }
    };

    // ==================== 初始化 ====================
    
    // 确保DOM加载完成后初始化
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            App.init();
        });
    } else {
        // DOM已经加载完成
        App.init();
    }

    // 暴露到全局以便调试
    window.App = App;
    window.DataManager = DataManager;
    window.Renderer = Renderer;

})();
