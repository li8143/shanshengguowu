// pages/merchant/products/products.js
const app = getApp()

Page({
  /**
   * 页面的初始数据
   */
  data: {
    statusBarHeight: 0,
    merchantInfo: {},
    loading: false,
    searchKeyword: '',
    showSearch: false,
    products: [],
    filteredProducts: [],
    currentPage: 1,
    pageSize: 10,
    hasMore: true,
    refreshing: false
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    console.log('商品列表页面加载')
    this.getSystemInfo()
    this.checkMerchantAuth()
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {
    console.log('商品列表页面显示')
    this.checkMerchantAuth()
    this.loadProducts(true)
  },

  /**
   * 获取系统信息
   */
  getSystemInfo() {
    const systemInfo = wx.getSystemInfoSync()
    this.setData({
      statusBarHeight: systemInfo.statusBarHeight
    })
  },

  /**
   * 检查商家权限
   */
  checkMerchantAuth() {
    if (!app.checkMerchantAuth()) {
      return false
    }
    
    this.setData({
      merchantInfo: app.globalData.merchantInfo
    })
    return true
  },

  /**
   * 加载商品列表
   * @param {boolean} refresh - 是否刷新数据
   */
  async loadProducts(refresh = false) {
    if (this.data.loading) return
    
    this.setData({ loading: true })
    
    try {
      const result = await wx.cloud.callFunction({
        name: 'getProducts',
        data: {
          merchantId: this.data.merchantInfo._id,
          page: refresh ? 1 : this.data.currentPage,
          pageSize: this.data.pageSize
        }
      })
      
      if (result.result.success) {
        const products = result.result.data
        
        this.setData({
          products: refresh ? products : [...this.data.products, ...products],
          filteredProducts: refresh ? products : [...this.data.products, ...products],
          currentPage: refresh ? 2 : this.data.currentPage + 1,
          hasMore: products.length === this.data.pageSize,
          refreshing: false
        })
        
        // 如果有搜索关键词，重新过滤
        if (this.data.searchKeyword) {
          this.filterProducts()
        }
      } else {
        wx.showToast({
          title: result.result.message || '加载失败',
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('加载商品列表失败:', error)
      wx.showToast({
        title: '网络错误，请重试',
        icon: 'none'
      })
    } finally {
      this.setData({ loading: false })
      wx.stopPullDownRefresh()
    }
  },

  /**
   * 搜索输入处理
   * @param {Object} e - 事件对象
   */
  onSearchInput(e) {
    const keyword = e.detail.value
    this.setData({ searchKeyword: keyword })
    this.filterProducts()
  },

  /**
   * 过滤商品
   */
  filterProducts() {
    const { products, searchKeyword } = this.data
    
    if (!searchKeyword.trim()) {
      this.setData({ filteredProducts: products })
      return
    }
    
    const filtered = products.filter(product => 
      product.name.toLowerCase().includes(searchKeyword.toLowerCase()) ||
      (product.description && product.description.toLowerCase().includes(searchKeyword.toLowerCase()))
    )
    
    this.setData({ filteredProducts: filtered })
  },

  /**
   * 切换搜索框显示
   */
  onToggleSearch() {
    const showSearch = !this.data.showSearch
    this.setData({ 
      showSearch,
      searchKeyword: showSearch ? this.data.searchKeyword : '',
      filteredProducts: showSearch ? this.data.filteredProducts : this.data.products
    })
  },

  /**
   * 清除搜索
   */
  onClearSearch() {
    this.setData({
      searchKeyword: '',
      filteredProducts: this.data.products
    })
  },

  /**
   * 编辑商品
   * @param {Object} e - 事件对象
   */
  onEditProduct(e) {
    const productId = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/merchant/product-edit/product-edit?id=${productId}`,
      events: {
        productSaved: () => {
          this.loadProducts(true)
        }
      }
    })
  },

  /**
   * 删除商品
   * @param {Object} e - 事件对象
   */
  onDeleteProduct(e) {
    const { id: productId, name: productName } = e.currentTarget.dataset
    
    wx.showModal({
      title: '确认删除',
      content: `确定要删除商品"${productName}"吗？此操作不可恢复。`,
      confirmText: '删除',
      confirmColor: '#ff4757',
      success: (res) => {
        if (res.confirm) {
          this.deleteProduct(productId)
        }
      }
    })
  },

  /**
   * 执行删除商品
   * @param {string} productId - 商品ID
   */
  async deleteProduct(productId) {
    wx.showLoading({ title: '删除中...' })
    
    try {
      const result = await wx.cloud.callFunction({
        name: 'deleteProduct',
        data: { productId }
      })
      
      if (result.result.success) {
        wx.showToast({
          title: '删除成功',
          icon: 'success'
        })
        this.loadProducts(true)
      } else {
        wx.showToast({
          title: result.result.message || '删除失败',
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('删除商品失败:', error)
      wx.showToast({
        title: '网络错误，请重试',
        icon: 'none'
      })
    } finally {
      wx.hideLoading()
    }
  },

  /**
   * 切换商品状态（上架/下架）
   * @param {Object} e - 事件对象
   */
  async onToggleStatus(e) {
    const { id: productId, status: currentStatus } = e.currentTarget.dataset
    const newStatus = currentStatus === 'active' ? 'inactive' : 'active'
    const statusText = newStatus === 'active' ? '上架' : '下架'
    
    wx.showLoading({ title: `${statusText}中...` })
    
    try {
      const result = await wx.cloud.callFunction({
        name: 'updateProductStatus',
        data: {
          productId,
          status: newStatus
        }
      })
      
      if (result.result.success) {
        wx.showToast({
          title: `${statusText}成功`,
          icon: 'success'
        })
        this.updateLocalProductStatus(productId, newStatus)
      } else {
        wx.showToast({
          title: result.result.message || `${statusText}失败`,
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('更新商品状态失败:', error)
      wx.showToast({
        title: '网络错误，请重试',
        icon: 'none'
      })
    } finally {
      wx.hideLoading()
    }
  },

  /**
   * 更新本地商品状态
   * @param {string} productId - 商品ID
   * @param {string} newStatus - 新状态
   */
  updateLocalProductStatus(productId, newStatus) {
    const products = this.data.products.map(product => {
      if (product._id === productId) {
        return { ...product, status: newStatus }
      }
      return product
    })
    
    const filteredProducts = this.data.filteredProducts.map(product => {
      if (product._id === productId) {
        return { ...product, status: newStatus }
      }
      return product
    })
    
    this.setData({ products, filteredProducts })
  },

  /**
   * 添加新商品
   */
  onAddProduct() {
    wx.navigateTo({
      url: '/pages/merchant/product-edit/product-edit',
      events: {
        productSaved: () => {
          this.loadProducts(true)
        }
      }
    })
  },

  /**
   * 查看商品详情
   * @param {Object} e - 事件对象
   */
  onProductDetail(e) {
    const productId = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/goods/goods?id=${productId}`
    })
  },

  /**
   * 格式化价格显示
   * @param {number} price - 价格
   * @returns {string} 格式化后的价格
   */
  formatPrice(price) {
    return parseFloat(price).toFixed(2)
  },

  /**
   * 获取库存状态
   * @param {number} stock - 库存数量
   * @returns {string} 库存状态
   */
  getStockStatus(stock) {
    if (stock <= 0) return 'out-of-stock'
    if (stock <= 10) return 'low-stock'
    return 'in-stock'
  },

  /**
   * 下拉刷新
   */
  onPullDownRefresh() {
    this.setData({ refreshing: true })
    this.loadProducts(true)
  },

  /**
   * 上拉加载更多
   */
  onReachBottom() {
    if (this.data.hasMore && !this.data.loading) {
      this.loadProducts()
    }
  },

  /**
   * 分享功能
   */
  onShareAppMessage() {
    return {
      title: '商品管理',
      path: '/pages/merchant/products/products'
    }
  }
})