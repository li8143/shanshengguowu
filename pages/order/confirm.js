// pages/order/confirm.js
const app = getApp()

Page({
  data: {
    orderData: null,
    loading: false,
    submitLoading: false,
    // 订单信息
    orderItems: [],
    totalAmount: 0,
    deliveryFee: 0,
    finalAmount: 0,
    // 配送信息
    deliveryInfo: null,
    // 支付方式
    paymentMethods: [
      { id: 'wechat', name: '微信支付', icon: '💳' },
      { id: 'cash', name: '货到付款', icon: '💰' }
    ],
    selectedPayment: 'wechat'
  },

  /**
   * 页面加载
   */
  onLoad(options) {
    // 检查用户权限
    if (!app.checkUserAuth()) {
      return
    }

    // 获取订单数据
    if (options.data) {
      try {
        const orderData = JSON.parse(decodeURIComponent(options.data))
        this.setData({ orderData })
        this.processOrderData(orderData)
      } catch (error) {
        console.error('解析订单数据失败:', error)
        wx.showToast({
          title: '订单数据错误',
          icon: 'none'
        })
        setTimeout(() => {
          wx.navigateBack()
        }, 1500)
      }
    } else {
      wx.showToast({
        title: '订单数据缺失',
        icon: 'none'
      })
      setTimeout(() => {
        wx.navigateBack()
      }, 1500)
    }
  },

  /**
   * 处理订单数据
   */
  processOrderData(orderData) {
    const items = orderData.items || []
    let totalAmount = 0
    let deliveryFee = 0

    // 计算商品总价和配送费
    const processedItems = items.map(item => {
      const itemTotal = item.goodsInfo.price * item.count
      totalAmount += itemTotal
      
      // 计算配送费（取最高的配送费）
      const itemDeliveryFee = this.getDeliveryFee(item.delivery.type)
      if (itemDeliveryFee > deliveryFee) {
        deliveryFee = itemDeliveryFee
      }

      return {
        ...item,
        itemTotal
      }
    })

    const finalAmount = totalAmount + deliveryFee

    // 处理配送信息
    const deliveryInfo = this.processDeliveryInfo(items[0]?.delivery)

    this.setData({
      orderItems: processedItems,
      totalAmount,
      deliveryFee,
      finalAmount,
      deliveryInfo
    })
  },

  /**
   * 处理配送信息
   */
  processDeliveryInfo(delivery) {
    if (!delivery) return null

    const deliveryConfig = {
      pickup: {
        icon: '🏪',
        title: '到店自提',
        desc: '免配送费，到店取货'
      },
      delivery: {
        icon: '🚴',
        title: '同城跑腿',
        desc: '1小时内送达'
      },
      express: {
        icon: '📦',
        title: '快递配送',
        desc: '2-3天送达'
      }
    }

    const config = deliveryConfig[delivery.type] || {}
    
    return {
      type: delivery.type,
      ...config,
      address: delivery.address,
      fee: this.getDeliveryFee(delivery.type)
    }
  },

  /**
   * 获取配送费用
   */
  getDeliveryFee(type) {
    const fees = {
      pickup: 0,
      delivery: 5,
      express: 8
    }
    return fees[type] || 0
  },

  /**
   * 选择支付方式
   */
  onPaymentSelect(e) {
    const paymentId = e.currentTarget.dataset.id
    this.setData({
      selectedPayment: paymentId
    })
  },

  /**
   * 提交订单
   */
  onSubmitOrder() {
    if (this.data.submitLoading) return

    // 验证订单数据
    if (!this.validateOrder()) {
      return
    }

    this.setData({ submitLoading: true })

    // 构建订单数据
    const orderData = this.buildOrderData()

    // 调用云函数创建订单
    wx.cloud.callFunction({
      name: 'createOrder',
      data: orderData
    }).then(res => {
      this.setData({ submitLoading: false })
      
      if (res.result.success) {
        wx.showToast({
          title: '订单创建成功',
          icon: 'success'
        })
        
        // 清空购物车中对应的商品（如果是从购物车来的）
        this.clearCartItems()
        
        // 跳转到订单详情或支付页面
        setTimeout(() => {
          if (this.data.selectedPayment === 'wechat') {
            this.processPayment(res.result.data.orderId)
          } else {
            // 货到付款，直接跳转到订单列表
            wx.redirectTo({
              url: '/pages/order/order'
            })
          }
        }, 1500)
      } else {
        wx.showToast({
          title: res.result.message || '订单创建失败',
          icon: 'none'
        })
      }
    }).catch(err => {
      this.setData({ submitLoading: false })
      console.error('创建订单失败:', err)
      wx.showToast({
        title: '网络错误，请重试',
        icon: 'none'
      })
    })
  },

  /**
   * 验证订单
   */
  validateOrder() {
    if (!this.data.orderItems || this.data.orderItems.length === 0) {
      wx.showToast({
        title: '订单商品不能为空',
        icon: 'none'
      })
      return false
    }

    if (!this.data.deliveryInfo) {
      wx.showToast({
        title: '配送信息不完整',
        icon: 'none'
      })
      return false
    }

    // 验证快递地址
    if (this.data.deliveryInfo.type === 'express' && !this.data.deliveryInfo.address) {
      wx.showToast({
        title: '请选择收货地址',
        icon: 'none'
      })
      return false
    }

    return true
  },

  /**
   * 构建订单数据
   */
  buildOrderData() {
    const userInfo = app.globalData.userInfo
    
    return {
      userId: userInfo._id,
      items: this.data.orderItems.map(item => ({
        productId: item.goodsId,
        quantity: item.count,
        price: item.goodsInfo.price,
        delivery: item.delivery
      })),
      delivery: this.data.deliveryInfo,
      payment: {
        method: this.data.selectedPayment,
        amount: this.data.finalAmount
      },
      amounts: {
        subtotal: this.data.totalAmount,
        deliveryFee: this.data.deliveryFee,
        total: this.data.finalAmount
      }
    }
  },

  /**
   * 清空购物车对应商品
   */
  clearCartItems() {
    // 如果是从购物车结算来的，需要清空对应商品
    // 这里可以根据实际需求实现
  },

  /**
   * 处理支付
   */
  processPayment(orderId) {
    // 这里应该调用微信支付接口
    wx.showModal({
      title: '支付功能',
      content: '支付功能需要接入微信支付，这里仅做演示',
      confirmText: '模拟支付',
      success: (res) => {
        if (res.confirm) {
          this.simulatePayment(orderId)
        } else {
          wx.redirectTo({
            url: '/pages/order/order'
          })
        }
      }
    })
  },

  /**
   * 模拟支付
   */
  simulatePayment(orderId) {
    wx.showLoading({ title: '支付中...' })
    
    setTimeout(() => {
      wx.hideLoading()
      wx.showToast({
        title: '支付成功',
        icon: 'success'
      })
      
      setTimeout(() => {
        wx.redirectTo({
          url: '/pages/order/order'
        })
      }, 1500)
    }, 2000)
  },

  /**
   * 修改地址
   */
  onChangeAddress() {
    wx.navigateTo({
      url: '/pages/address/address?from=confirm'
    })
  }
})