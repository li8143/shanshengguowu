// pages/goods/goods.js
const app = getApp()

Page({
  data: {
    goodsId: '',
    goodsDetail: {},
    selectedDelivery: '',
    selectedAddress: null,
    quantity: 1,
    loading: true,
    // 新增：配送方式配置
    deliveryConfig: {
      pickup: {
        icon: '🏪',
        title: '到店自提',
        desc: '免配送费，到店取货',
        price: 0,
        priceText: '免费'
      },
      delivery: {
        icon: '🚴',
        title: '同城跑腿',
        desc: '1小时内送达',
        price: 5,
        priceText: '¥5'
      },
      express: {
        icon: '📦',
        title: '快递配送',
        desc: '2-3天送达',
        price: 8,
        priceText: '¥8'
      }
    }
  },

  onLoad(options) {
    // 检查登录状态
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
          } else {
            wx.navigateBack()
          }
        }
      })
      return
    }

    if (options.id) {
      this.setData({ goodsId: options.id })
      this.loadGoodsDetail()
    } else {
      wx.showToast({
        title: '商品不存在',
        icon: 'none'
      })
      setTimeout(() => {
        wx.navigateBack()
      }, 1500)
    }
  },

  onShow() {
    // 加载默认地址
    this.loadDefaultAddress()
  },

  /**
   * 加载商品详情
   */
  loadGoodsDetail() {
    this.setData({ loading: true })
    
    const db = wx.cloud.database()
    db.collection('products')
      .doc(this.data.goodsId)
      .get()
      .then(res => {
        if (res.data) {
          this.setData({
            goodsDetail: res.data,
            loading: false
          })
          
          // 自动选择第一个可用的配送方式
          if (res.data.deliveryTypes && res.data.deliveryTypes.length > 0) {
            this.setData({ selectedDelivery: res.data.deliveryTypes[0] })
            
            // 如果默认选择快递，加载默认地址
            if (res.data.deliveryTypes[0] === 'express') {
              this.loadDefaultAddress()
            }
          }
        } else {
          wx.showToast({
            title: '商品不存在',
            icon: 'none'
          })
          setTimeout(() => {
            wx.navigateBack()
          }, 1500)
        }
      })
      .catch(err => {
        console.error('加载商品详情失败:', err)
        this.setData({ loading: false })
        wx.showToast({
          title: '加载失败',
          icon: 'none'
        })
      })
  },

  /**
   * 加载默认收货地址
   */
  loadDefaultAddress() {
    if (this.data.selectedDelivery === 'express') {
      const db = wx.cloud.database()
      db.collection('addresses')
        .where({
          userId: app.globalData.userInfo.openid,
          isDefault: true
        })
        .get()
        .then(res => {
          if (res.data.length > 0) {
            this.setData({ selectedAddress: res.data[0] })
          }
        })
        .catch(err => {
          console.error('加载默认地址失败:', err)
        })
    }
  },

  /**
   * 配送方式选择
   * @param {Object} e - 事件对象
   */
  onDeliverySelect(e) {
    const type = e.currentTarget.dataset.type
    this.setData({ 
      selectedDelivery: type,
      selectedAddress: type === 'express' ? this.data.selectedAddress : null
    })
    
    // 如果选择快递，加载默认地址
    if (type === 'express') {
      this.loadDefaultAddress()
    }
  },

  /**
   * 地址选择
   */
  onAddressSelect() {
    wx.navigateTo({
      url: '/pages/address/address?mode=select',
      events: {
        // 监听地址选择结果
        selectAddress: (address) => {
          this.setData({ selectedAddress: address })
        }
      }
    })
  },

  // 地址管理
  onAddressManage() {
    wx.navigateTo({
      url: '/pages/address/address'
    })
  },

  // 数量变更
  onQuantityChange(e) {
    const type = e.currentTarget.dataset.type
    let quantity = this.data.quantity
    
    if (type === 'plus' && quantity < this.data.goodsDetail.stock) {
      quantity += 1
    } else if (type === 'minus' && quantity > 1) {
      quantity -= 1
    }
    
    this.setData({ quantity })
  },

  // 数量输入
  onQuantityInput(e) {
    let quantity = parseInt(e.detail.value) || 1
    
    if (quantity < 1) {
      quantity = 1
    } else if (quantity > this.data.goodsDetail.stock) {
      quantity = this.data.goodsDetail.stock
      wx.showToast({
        title: '超出库存数量',
        icon: 'none'
      })
    }
    
    this.setData({ quantity })
  },

  /**
   * 添加到购物车
   */
  onAddToCart() {
    if (!this.validateSelection()) {
      return
    }

    // 构建购物车项数据结构
    const cartItem = {
      goodsId: this.data.goodsId,
      count: this.data.quantity,
      delivery: {
        type: this.data.selectedDelivery,
        address: this.data.selectedDelivery === 'express' ? this.data.selectedAddress : null
      },
      // 商品基本信息
      goodsInfo: {
        name: this.data.goodsDetail.name,
        price: this.data.goodsDetail.price,
        image: this.data.goodsDetail.images[0],
        stock: this.data.goodsDetail.stock
      },
      addTime: new Date().getTime()
    }

    // 获取当前购物车
    let cart = wx.getStorageSync('cart') || []
    
    // 查找是否已存在相同商品和配送方式的项
    const existIndex = cart.findIndex(item => 
      item.goodsId === this.data.goodsId && 
      item.delivery.type === this.data.selectedDelivery &&
      this.isSameAddress(item.delivery.address, this.data.selectedAddress)
    )
    
    if (existIndex >= 0) {
      // 增加数量
      const newCount = cart[existIndex].count + this.data.quantity
      if (newCount <= this.data.goodsDetail.stock) {
        cart[existIndex].count = newCount
        cart[existIndex].addTime = new Date().getTime() // 更新添加时间
      } else {
        wx.showToast({
          title: '超出库存数量',
          icon: 'none'
        })
        return
      }
    } else {
      // 添加新商品
      cart.push(cartItem)
    }

    // 保存购物车到云数据库（可选）
    this.saveCartToCloud(cart)
    
    // 保存到本地存储
    wx.setStorageSync('cart', cart)
    
    wx.showToast({
      title: '已加入购物车',
      icon: 'success'
    })
  },

  /**
   * 立即购买
   */
  onBuyNow() {
    if (!this.validateSelection()) {
      return
    }

    // 创建订单数据
    const orderData = {
      items: [{
        goodsId: this.data.goodsId,
        count: this.data.quantity,
        delivery: {
          type: this.data.selectedDelivery,
          address: this.data.selectedDelivery === 'express' ? this.data.selectedAddress : null
        },
        goodsInfo: {
          name: this.data.goodsDetail.name,
          price: this.data.goodsDetail.price,
          image: this.data.goodsDetail.images[0]
        }
      }]
    }

    // 跳转到订单确认页面
    wx.navigateTo({
      url: `/pages/order/confirm?data=${encodeURIComponent(JSON.stringify(orderData))}`
    })
  },

  /**
   * 比较两个地址是否相同
   * @param {Object} addr1 - 地址1
   * @param {Object} addr2 - 地址2
   * @returns {boolean} 是否相同
   */
  isSameAddress(addr1, addr2) {
    if (!addr1 && !addr2) return true
    if (!addr1 || !addr2) return false
    return addr1._id === addr2._id
  },

  /**
   * 保存购物车到云数据库
   * @param {Array} cart - 购物车数据
   */
  saveCartToCloud(cart) {
    if (!app.globalData.userInfo) return
    
    const db = wx.cloud.database()
    db.collection('cart')
      .where({
        userId: app.globalData.userInfo.openid
      })
      .get()
      .then(res => {
        if (res.data.length > 0) {
          // 更新现有购物车
          return db.collection('cart').doc(res.data[0]._id).update({
            data: {
              items: cart,
              updateTime: new Date()
            }
          })
        } else {
          // 创建新购物车
          return db.collection('cart').add({
            data: {
              userId: app.globalData.userInfo.openid,
              items: cart,
              createTime: new Date(),
              updateTime: new Date()
            }
          })
        }
      })
      .catch(err => {
        console.error('保存购物车到云端失败:', err)
      })
  },

  /**
   * 获取配送费用
   * @param {string} type - 配送类型
   * @returns {number} 配送费用
   */
  getDeliveryPrice(type) {
    return this.data.deliveryConfig[type]?.price || 0
  },

  // 验证选择
  validateSelection() {
    if (!this.data.selectedDelivery) {
      wx.showToast({
        title: '请选择配送方式',
        icon: 'none'
      })
      return false
    }

    if (this.data.selectedDelivery === 'express' && !this.data.selectedAddress) {
      wx.showToast({
        title: '请选择收货地址',
        icon: 'none'
      })
      return false
    }

    if (this.data.quantity <= 0 || this.data.quantity > this.data.goodsDetail.stock) {
      wx.showToast({
        title: '商品数量不正确',
        icon: 'none'
      })
      return false
    }

    return true
  },

  // 分享
  onShareAppMessage() {
    return {
      title: this.data.goodsDetail.name,
      path: `/pages/goods/goods?id=${this.data.goodsId}`,
      imageUrl: this.data.goodsDetail.images[0]
    }
  }
})