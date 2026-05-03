// 数据管理模块
const DataManager = {
    STORAGE_KEY: 'campus_swap_items',

    // 获取所有物品
    getAllItems() {
        const items = localStorage.getItem(this.STORAGE_KEY);
        return items ? JSON.parse(items) : [];
    },

    // 保存物品列表
    saveItems(items) {
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(items));
    },

    // 添加新物品
    addItem(item) {
        const items = this.getAllItems();
        items.unshift(item);
        this.saveItems(items);
        return item;
    },

    // 删除物品
    deleteItem(id) {
        const items = this.getAllItems();
        const filteredItems = items.filter(item => item.id !== id);
        this.saveItems(filteredItems);
        return filteredItems;
    },

    // 生成唯一ID
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    },

    // 格式化日期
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

// 渲染模块
const Renderer = {
    // 获取品类对应的颜色类
    getCategoryClass(category) {
        const categoryMap = {
            '电子产品': 'category-电子产品',
            '生活用品': 'category-生活用品',
            '学习用品': 'category-学习用品',
            '体育用品': 'category-体育用品',
            '服饰配饰': 'category-服饰配饰',
            '其他': 'category-其他'
        };
        return categoryMap[category] || 'category-其他';
    },

    // 渲染单个物品卡片
    renderItemCard(item) {
        const categoryClass = this.getCategoryClass(item.category);
        const formattedDate = DataManager.formatDate(item.createdAt);

        return `
            <div class="item-card" data-id="${item.id}">
                <div class="item-header">
                    <h3 class="item-name">${this.escapeHtml(item.name)}</h3>
                    <span class="category-badge ${categoryClass}">${this.escapeHtml(item.category)}</span>
                </div>
                <div class="item-location">${this.escapeHtml(item.location)}</div>
                ${item.price ? `<div class="item-price">💱 ${this.escapeHtml(item.price)}</div>` : ''}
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

    // HTML转义
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    },

    // 渲染物品列表
    renderItems(items) {
        const itemsList = document.getElementById('itemsList');
        
        if (items.length === 0) {
            itemsList.innerHTML = '<p class="empty-message">暂无闲置物品，快来发布第一个吧！</p>';
            return;
        }

        itemsList.innerHTML = items.map(item => this.renderItemCard(item)).join('');

        // 绑定删除按钮事件
        this.bindDeleteEvents();
    },

    // 绑定删除按钮事件
    bindDeleteEvents() {
        const deleteButtons = document.querySelectorAll('.delete-btn');
        deleteButtons.forEach(button => {
            button.addEventListener('click', (e) => {
                const id = e.target.dataset.id;
                if (confirm('确定要删除这条闲置物品信息吗？')) {
                    DataManager.deleteItem(id);
                    App.filterAndRenderItems();
                }
            });
        });
    }
};

// 主应用模块
const App = {
    // 初始化
    init() {
        this.bindEvents();
        this.filterAndRenderItems();
    },

    // 绑定事件
    bindEvents() {
        // 表单提交事件
        const form = document.getElementById('publishForm');
        form.addEventListener('submit', (e) => this.handleFormSubmit(e));

        // 筛选事件
        const filterCategory = document.getElementById('filterCategory');
        const searchKeyword = document.getElementById('searchKeyword');

        filterCategory.addEventListener('change', () => this.filterAndRenderItems());
        searchKeyword.addEventListener('input', () => this.filterAndRenderItems());
    },

    // 处理表单提交
    handleFormSubmit(e) {
        e.preventDefault();

        const formData = {
            id: DataManager.generateId(),
            name: document.getElementById('itemName').value.trim(),
            category: document.getElementById('itemCategory').value,
            location: document.getElementById('itemLocation').value.trim(),
            price: document.getElementById('itemPrice').value.trim(),
            description: document.getElementById('itemDescription').value.trim(),
            contact: document.getElementById('contactInfo').value.trim(),
            createdAt: Date.now()
        };

        // 验证必填字段
        if (!formData.name || !formData.category || !formData.location || 
            !formData.description || !formData.contact) {
            alert('请填写所有必填项！');
            return;
        }

        // 保存数据
        DataManager.addItem(formData);

        // 重置表单
        e.target.reset();

        // 重新渲染列表
        this.filterAndRenderItems();

        // 显示成功提示
        alert('物品发布成功！');

        // 滚动到列表区域
        document.getElementById('itemsList').scrollIntoView({ behavior: 'smooth' });
    },

    // 筛选并渲染物品
    filterAndRenderItems() {
        let items = DataManager.getAllItems();
        
        const selectedCategory = document.getElementById('filterCategory').value;
        const keyword = document.getElementById('searchKeyword').value.toLowerCase().trim();

        // 按品类筛选
        if (selectedCategory) {
            items = items.filter(item => item.category === selectedCategory);
        }

        // 按关键词搜索
        if (keyword) {
            items = items.filter(item => 
                item.name.toLowerCase().includes(keyword) ||
                item.description.toLowerCase().includes(keyword) ||
                item.location.toLowerCase().includes(keyword)
            );
        }

        // 渲染筛选后的结果
        Renderer.renderItems(items);
    }
};

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
    App.init();
});
