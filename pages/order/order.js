// pages/order/order.js
const app = getApp()

Page({
  data: {
    currentStatus: 'all',
    statusTabs: [
      { value: 'all', label: '全部', count: 0 },
      { value: 'unpaid', label: '待付款', count: 0 },
      { value: 'paid', label: '待发货', count: 0 },
      { value: 'shipped', label: '待收货', count: 0 },
      { value: 'completed', label: '已完成', count: 0 },
      { value: 'cancelled', label: '已取消', count: 0 }
    ],
    orderList: [],
    loading: false,
    emptyText: '暂无订单',
    showCancelModal: false,
    selectedOrderId: '',
    selectedReason: '',
    cancelReasons: [
      { value: 'change_mind', label: '不想要了' },
      { value: 'wrong_order', label: '下错订单' },
      { value: 'price_issue', label: '价格问题' },
      { value: 'delivery_issue', label: '配送问题' },
      { value: 'other', label: '其他原因' }
    ]
  },

  onLoad(options) {
    // 检查登录状态
    this.checkLogin()
    
    // 如果有传入状态参数，设置当前状态
    if (options.status) {
      this.setData({ currentStatus: options.status })
    }
    
    this.loadOrders()
    this.loadOrderCounts()
  },

  onShow() {
    // 刷新订单列表
    this.loadOrders()
    this.loadOrderCounts()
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

  // 状态切换
  onStatusChange(e) {
    const status = e.currentTarget.dataset.status
    this.setData({ currentStatus: status })
    this.loadOrders()
  },

  // 加载订单列表
  loadOrders() {
    if (!app.globalData.userInfo) {
      return
    }

    this.setData({ loading: true })
    
    const db = wx.cloud.database()
    let query = db.collection('orders').where({
      userId: app.globalData.userInfo.openid
    })

    // 状态筛选
    if (this.data.currentStatus !== 'all') {
      query = query.where({
        status: this.data.currentStatus
      })
    }

    query.orderBy('createTime', 'desc')
      .limit(20)
      .get()
      .then(res => {
        const orderList = res.data.map(order => {
          return {
            ...order,
            statusText: this.getStatusText(order.status),
            createTime: this.formatTime(order.createTime)
          }
        })
        
        this.setData({
          orderList,
          loading: false,
          emptyText: this.getEmptyText()
        })
      })
      .catch(err => {
        console.error('加载订单失败:', err)
        this.setData({ loading: false })
        wx.showToast({
          title: '加载失败',
          icon: 'none'
        })
      })
  },

  // 加载订单数量统计
  loadOrderCounts() {
    if (!app.globalData.userInfo) {
      return
    }

    const db = wx.cloud.database()
    const promises = this.data.statusTabs.map(tab => {
      if (tab.value === 'all') {
        return db.collection('orders')
          .where({ userId: app.globalData.userInfo.openid })
          .count()
      } else {
        return db.collection('orders')
          .where({ 
            userId: app.globalData.userInfo.openid,
            status: tab.value
          })
          .count()
      }
    })

    Promise.all(promises)
      .then(results => {
        const statusTabs = this.data.statusTabs.map((tab, index) => ({
          ...tab,
          count: results[index].total
        }))
        
        this.setData({ statusTabs })
      })
      .catch(err => {
        console.error('加载订单统计失败:', err)
      })
  },

  // 获取状态文本
  getStatusText(status) {
    const statusMap = {
      'unpaid': '待付款',
      'paid': '待发货',
      'pending': '待发货',
      'shipped': '待收货',
      'completed': '已完成',
      'cancelled': '已取消'
    }
    return statusMap[status] || '未知状态'
  },

  // 获取空状态文本
  getEmptyText() {
    const textMap = {
      'all': '暂无订单',
      'unpaid': '暂无待付款订单',
      'paid': '暂无待发货订单',
      'shipped': '暂无待收货订单',
      'completed': '暂无已完成订单',
      'cancelled': '暂无已取消订单'
    }
    return textMap[this.data.currentStatus] || '暂无订单'
  },

  // 格式化时间
  formatTime(timestamp) {
    const date = new Date(timestamp)
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    const hour = String(date.getHours()).padStart(2, '0')
    const minute = String(date.getMinutes()).padStart(2, '0')
    
    return `${year}-${month}-${day} ${hour}:${minute}`
  },

  // 商品详情
  onGoodsDetail(e) {
    const goodsId = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/goods/goods?id=${goodsId}`
    })
  },

  // 订单详情
  onOrderDetail(e) {
    const orderId = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/order/detail?id=${orderId}`
    })
  },

  /**
   * 取消订单
   * @param {Object} e - 事件对象
   */
  onCancelOrder(e) {
    const orderId = e.currentTarget.dataset.orderid
    const order = this.data.orderList.find(item => item._id === orderId)
    
    if (!order) {
      wx.showToast({
        title: '订单不存在',
        icon: 'none'
      })
      return
    }
    
    // 检查订单状态
    const cancellableStatuses = ['pending', 'paid', 'confirmed']
    if (!cancellableStatuses.includes(order.status)) {
      wx.showToast({
        title: '当前状态无法取消',
        icon: 'none'
      })
      return
    }
    
    wx.showModal({
      title: '确认取消',
      content: '确定要取消这个订单吗？取消后商品库存将自动恢复。',
      confirmText: '确认取消',
      cancelText: '再想想',
      success: (res) => {
        if (res.confirm) {
          this.cancelOrder(orderId)
        }
      }
    })
  },

  /**
   * 执行取消订单操作
   * @param {string} orderId - 订单ID
   */
  cancelOrder(orderId) {
    wx.showLoading({
      title: '取消中...'
    })
    
    wx.cloud.callFunction({
      name: 'orderCancel',
      data: {
        orderId: orderId,
        cancelReason: '用户主动取消',
        operatorType: 'user',
        operatorId: app.globalData.userInfo?.openid
      }
    }).then(res => {
      wx.hideLoading()
      
      if (res.result.success) {
        wx.showToast({
          title: '取消成功',
          icon: 'success'
        })
        
        // 刷新订单列表
        this.loadOrderList(true)
        this.loadOrderCounts()
      } else {
        wx.showToast({
          title: res.result.message || '取消失败',
          icon: 'none'
        })
      }
    }).catch(err => {
      wx.hideLoading()
      console.error('取消订单失败:', err)
      wx.showToast({
        title: '取消失败',
        icon: 'none'
      })
    })
  },

  // 关闭取消弹窗
  onCloseCancelModal() {
    this.setData({
      showCancelModal: false,
      selectedOrderId: '',
      selectedReason: ''
    })
  },

  // 选择取消原因
  onReasonSelect(e) {
    const reason = e.currentTarget.dataset.value
    this.setData({ selectedReason: reason })
  },

  // 确认取消订单
  onConfirmCancel() {
    if (!this.data.selectedReason) {
      wx.showToast({
        title: '请选择取消原因',
        icon: 'none'
      })
      return
    }

    wx.showLoading({ title: '处理中...' })

    // 调用云函数取消订单
    wx.cloud.callFunction({
      name: 'cancelOrder',
      data: {
        orderId: this.data.selectedOrderId,
        reason: this.data.selectedReason
      }
    }).then(res => {
      wx.hideLoading()
      
      if (res.result.success) {
        wx.showToast({
          title: '订单已取消',
          icon: 'success'
        })
        
        this.onCloseCancelModal()
        this.loadOrders()
        this.loadOrderCounts()
      } else {
        wx.showToast({
          title: res.result.message || '取消失败',
          icon: 'none'
        })
      }
    }).catch(err => {
      wx.hideLoading()
      console.error('取消订单失败:', err)
      wx.showToast({
        title: '取消失败，请重试',
        icon: 'none'
      })
    })
  },

  // 删除订单
  onDeleteOrder(e) {
    const orderId = e.currentTarget.dataset.id
    
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这个订单吗？',
      success: (res) => {
        if (res.confirm) {
          this.deleteOrder(orderId)
        }
      }
    })
  },

  // 执行删除订单
  deleteOrder(orderId) {
    wx.showLoading({ title: '删除中...' })

    wx.cloud.callFunction({
      name: 'deleteOrder',
      data: { orderId }
    }).then(res => {
      wx.hideLoading()
      
      if (res.result.success) {
        wx.showToast({
          title: '订单已删除',
          icon: 'success'
        })
        
        this.loadOrders()
        this.loadOrderCounts()
      } else {
        wx.showToast({
          title: res.result.message || '删除失败',
          icon: 'none'
        })
      }
    }).catch(err => {
      wx.hideLoading()
      console.error('删除订单失败:', err)
      wx.showToast({
        title: '删除失败，请重试',
        icon: 'none'
      })
    })
  },

  // 支付订单
  onPayOrder(e) {
    const orderId = e.currentTarget.dataset.id
    
    // 这里应该调用支付接口
    wx.showModal({
      title: '支付功能',
      content: '支付功能需要接入微信支付，这里仅做演示',
      confirmText: '模拟支付',
      success: (res) => {
        if (res.confirm) {
          this.simulatePayment(orderId)
        }
      }
    })
  },

  // 模拟支付
  simulatePayment(orderId) {
    wx.showLoading({ title: '支付中...' })

    // 模拟支付成功
    setTimeout(() => {
      wx.hideLoading()
      wx.showToast({
        title: '支付成功',
        icon: 'success'
      })
      
      this.loadOrders()
      this.loadOrderCounts()
    }, 2000)
  },

  // 确认收货
  onConfirmReceive(e) {
    const orderId = e.currentTarget.dataset.id
    
    wx.showModal({
      title: '确认收货',
      content: '确认已收到商品吗？',
      success: (res) => {
        if (res.confirm) {
          this.confirmReceive(orderId)
        }
      }
    })
  },

  // 执行确认收货
  confirmReceive(orderId) {
    wx.showLoading({ title: '处理中...' })

    wx.cloud.callFunction({
      name: 'confirmReceive',
      data: { orderId }
    }).then(res => {
      wx.hideLoading()
      
      if (res.result.success) {
        wx.showToast({
          title: '确认收货成功',
          icon: 'success'
        })
        
        this.loadOrders()
        this.loadOrderCounts()
      } else {
        wx.showToast({
          title: res.result.message || '操作失败',
          icon: 'none'
        })
      }
    }).catch(err => {
      wx.hideLoading()
      console.error('确认收货失败:', err)
      wx.showToast({
        title: '操作失败，请重试',
        icon: 'none'
      })
    })
  },

  // 再次购买
  onOrderAgain(e) {
    const order = e.currentTarget.dataset.order
    
    // 将订单商品加入购物车
    let cart = wx.getStorageSync('cart') || []
    
    order.goods.forEach(goods => {
      const existIndex = cart.findIndex(item => 
        item._id === goods.goodsId && 
        item.selectedDelivery === goods.selectedDelivery
      )
      
      if (existIndex >= 0) {
        cart[existIndex].quantity += goods.quantity
      } else {
        cart.push({
          _id: goods.goodsId,
          name: goods.name,
          price: goods.price,
          images: [goods.image],
          quantity: goods.quantity,
          selectedDelivery: goods.selectedDelivery,
          deliveryMethods: [goods.selectedDelivery]
        })
      }
    })
    
    wx.setStorageSync('cart', cart)
    
    wx.showToast({
      title: '已加入购物车',
      icon: 'success'
    })
    
    setTimeout(() => {
      wx.switchTab({
        url: '/pages/cart/cart'
      })
    }, 1500)
  },

  // 去逛逛
  onGoShopping() {
    wx.switchTab({
      url: '/pages/index/index'
    })
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.loadOrders()
    this.loadOrderCounts()
    wx.stopPullDownRefresh()
  },

  // 上拉加载更多
  onReachBottom() {
    // 这里可以实现分页加载
    console.log('加载更多订单')
  }
})