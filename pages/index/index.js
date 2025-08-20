// pages/index/index.js
const app = getApp()

Page({
  data: {
    searchKeyword: '',
    currentCategory: 'all',
    banners: [
      {
        id: 1,
        image: 'https://via.placeholder.com/750x300/07C160/FFFFFF?text=山生果物'
      },
      {
        id: 2,
        image: 'https://via.placeholder.com/750x300/4dd865/FFFFFF?text=新鲜水果'
      }
    ],
    categories: [
      { id: 'all', name: '全部', icon: 'https://via.placeholder.com/60x60/07C160/FFFFFF?text=全' },
      { id: 'fruit', name: '水果', icon: 'https://via.placeholder.com/60x60/07C160/FFFFFF?text=果' },
      { id: 'vegetable', name: '蔬菜', icon: 'https://via.placeholder.com/60x60/07C160/FFFFFF?text=菜' },
      { id: 'meat', name: '肉类', icon: 'https://via.placeholder.com/60x60/07C160/FFFFFF?text=肉' },
      { id: 'seafood', name: '海鲜', icon: 'https://via.placeholder.com/60x60/07C160/FFFFFF?text=海' }
    ],
    goodsList: [],
    loading: false,
    cartCount: 0
  },

  onLoad() {
    // 检查登录状态
    this.checkLogin()
    // 加载数据
    this.loadGoods()
    this.updateCartCount()
  },

  onShow() {
    // 更新购物车数量
    this.updateCartCount()
  },

  // 检查登录状态
  checkLogin() {
    if (!app.globalData.isLogin) {
      wx.showModal({
        title: '提示',
        content: '请先登录',
        confirmText: '去登录',
        success: (res) => {
          if (res.confirm) {
            wx.navigateTo({
              url: '/pages/login/login'
            })
          }
        }
      })
    }
  },

  // 加载商品数据
  loadGoods() {
    console.log('=== 开始加载商品数据 ===')
    console.log('当前分类:', this.data.currentCategory)
    console.log('搜索关键词:', this.data.searchKeyword)
    
    this.setData({ loading: true })
    
    const requestData = {
      page: 1,
      limit: 20,
      category: this.data.currentCategory === 'all' ? undefined : this.data.currentCategory,
      keyword: this.data.searchKeyword || undefined,
      status: 'active',
      sortBy: 'createTime',
      sortOrder: 'desc'
    }
    
    console.log('云函数请求参数:', requestData)
    
    // 使用云函数获取商品数据
    wx.cloud.callFunction({
      name: 'getProducts',
      data: requestData
    }).then(res => {
      console.log('=== 云函数调用成功 ===')
      console.log('完整返回结果:', res)
      console.log('result字段:', res.result)
      
      if (res.result && res.result.success) {
        console.log('商品数据:', res.result.data)
        console.log('商品数组:', res.result.data.products)
        console.log('商品数量:', res.result.data.products ? res.result.data.products.length : 0)
        
        // 修改这里：正确提取products数组
        const products = res.result.data.products || []
        
        this.setData({
          goodsList: products,  // 确保这里是商品数组
          loading: false
        })
        
        console.log('页面数据已更新')
        console.log('this.data.goodsList:', this.data.goodsList)
        console.log('goodsList长度:', this.data.goodsList.length)
      } else {
        console.error('云函数返回失败:', res.result)
        this.setData({ loading: false })
        wx.showToast({
          title: res.result ? res.result.error || '加载失败' : '加载失败',
          icon: 'none'
        })
      }
    }).catch(err => {
      console.error('=== 云函数调用失败 ===')
      console.error('错误详情:', err)
      this.setData({ loading: false })
      wx.showToast({
        title: '网络错误，请重试',
        icon: 'none'
      })
    })
  },

  // 搜索输入
  onSearchInput(e) {
    this.setData({
      searchKeyword: e.detail.value
    })
    // 防抖搜索
    clearTimeout(this.searchTimer)
    this.searchTimer = setTimeout(() => {
      this.loadGoods()
    }, 500)
  },

  // 分类切换
  onCategoryTap(e) {
    const categoryId = e.currentTarget.dataset.id
    this.setData({
      currentCategory: categoryId
    })
    this.loadGoods()
  },

  // 商品详情
  onGoodsDetail(e) {
    const goodsId = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/goods/goods?id=${goodsId}`
    })
  },

  // 添加到购物车
  onAddToCart(e) {
    if (!app.globalData.isLogin) {
      this.checkLogin()
      return
    }

    const item = e.currentTarget.dataset.item
    
    // 检查库存
    if (item.stock <= 0) {
      wx.showToast({
        title: '商品已售罄',
        icon: 'none'
      })
      return
    }

    // 获取当前购物车
    let cart = wx.getStorageSync('cart') || []
    
    // 查找是否已存在该商品
    const existIndex = cart.findIndex(cartItem => cartItem._id === item._id)
    
    if (existIndex >= 0) {
      // 增加数量
      if (cart[existIndex].quantity < item.stock) {
        cart[existIndex].quantity += 1
      } else {
        wx.showToast({
          title: '库存不足',
          icon: 'none'
        })
        return
      }
    } else {
      // 添加新商品
      cart.push({
        ...item,
        quantity: 1,
        selectedDelivery: item.deliveryMethods[0] // 默认选择第一个配送方式
      })
    }

    // 保存购物车
    wx.setStorageSync('cart', cart)
    
    // 更新购物车数量
    this.updateCartCount()
    
    wx.showToast({
      title: '已加入购物车',
      icon: 'success'
    })
  },

  // 更新购物车数量
  updateCartCount() {
    const cart = wx.getStorageSync('cart') || []
    const count = cart.reduce((total, item) => total + item.quantity, 0)
    this.setData({ cartCount: count })
    app.globalData.cartCount = count
  },

  // 跳转购物车
  onCartTap() {
    wx.switchTab({
      url: '/pages/cart/cart'
    })
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.loadGoods()
    wx.stopPullDownRefresh()
  },

  // 上拉加载更多
  onReachBottom() {
    // 这里可以实现分页加载
    console.log('加载更多')
  }
})