// pages/merchant/dashboard/dashboard.js
const app = getApp()

Page({
  data: {
    statusBarHeight: 0,
    merchantInfo: {},
    loading: false,
    notificationCount: 0,
    updateTime: '',
    todayData: {
      orderCount: 0,
      orderTrend: 0,
      salesAmount: '0.00',
      salesTrend: 0,
      productCount: 0,
      lowStockCount: 0,
      customerCount: 0,
      customerTrend: 0
    },
    pendingItems: [],
    pendingOrderCount: 0,
    chartPeriod: 'week'
  },

  onLoad(options) {
    // 获取系统信息
    this.getSystemInfo()
    
    // 检查商家权限
    if (!app.checkMerchantAuth()) {
      return // 权限检查失败会自动跳转
    }
    
    // 权限检查通过，加载数据
    this.loadDashboardData()
  },

  onShow() {
    // 每次显示时检查权限
    if (!app.checkMerchantAuth()) {
      return
    }
    
    // 刷新数据
    this.loadDashboardData()
  },

  // 获取系统信息
  getSystemInfo() {
    const systemInfo = wx.getSystemInfoSync()
    this.setData({
      statusBarHeight: systemInfo.statusBarHeight
    })
  },

  // 加载仪表板数据
  loadDashboardData() {
    this.setData({ loading: true })
    
    // 并行加载多个数据
    Promise.all([
      this.loadTodayData(),
      this.loadPendingItems(),
      this.loadNotificationCount()
    ]).then(() => {
      this.setData({ 
        loading: false,
        updateTime: this.formatTime(new Date())
      })
    }).catch(err => {
      console.error('加载数据失败:', err)
      this.setData({ loading: false })
      wx.showToast({
        title: '加载数据失败',
        icon: 'none'
      })
    })
  },

  // 加载今日数据
  // 加载今日数据
  loadTodayData() {
    return wx.cloud.callFunction({
      name: 'getMerchantDashboard',
      data: {
        type: 'today'
      }
    }).then(res => {
      if (res.result.success) {
        this.setData({
          todayData: res.result.data
        })
      }
    })
  },

  // 加载待处理事项
  loadPendingItems() {
    return wx.cloud.callFunction({
      name: 'getMerchantPending',
      data: {}
    }).then(res => {
      if (res.result.success) {
        const pendingItems = res.result.data
        const pendingOrderCount = pendingItems.find(item => item.type === 'order')?.count || 0
        
        this.setData({
          pendingItems,
          pendingOrderCount
        })
      }
    })
  },

  // 加载通知数量
  loadNotificationCount() {
    return wx.cloud.callFunction({
      name: 'getMerchantNotifications',
      data: {
        unreadOnly: true
      }
    }).then(res => {
      if (res.result.success) {
        this.setData({
          notificationCount: res.result.count
        })
      }
    })
  },

  // 格式化时间
  formatTime(date) {
    const hour = String(date.getHours()).padStart(2, '0')
    const minute = String(date.getMinutes()).padStart(2, '0')
    return `${hour}:${minute}`
  },

  // 通知按钮
  onNotification() {
    wx.navigateTo({
      url: '/pages/merchant/notifications/notifications'
    })
  },

  // 设置按钮
  onSettings() {
    wx.navigateTo({
      url: '/pages/merchant/settings/settings'
    })
  },

  // 查看订单
  onViewOrders() {
    wx.navigateTo({
      url: '/pages/merchant/orders/orders'
    })
  },

  // 查看销售
  onViewSales() {
    wx.navigateTo({
      url: '/pages/merchant/analytics/analytics?tab=sales'
    })
  },

  // 查看商品
  onViewProducts() {
    wx.navigateTo({
      url: '/pages/merchant/products/products'
    })
  },

  // 查看客户
  onViewCustomers() {
    wx.navigateTo({
      url: '/pages/merchant/customers/customers'
    })
  },

  /**
   * 添加商品
   * 作用：跳转至商品编辑页，mode=add 表示新增模式
   */
  onAddProduct() {
    wx.navigateTo({
      url: '/pages/merchant/product-edit/product-edit?mode=add'
    })
  },

  // 扫码入库
  onScanCode() {
    wx.scanCode({
      success: (res) => {
        console.log('扫码结果:', res)
        // 处理扫码结果
        this.handleScanResult(res.result)
      },
      fail: (err) => {
        console.error('扫码失败:', err)
        wx.showToast({
          title: '扫码失败',
          icon: 'none'
        })
      }
    })
  },

  // 处理扫码结果
  handleScanResult(result) {
    // 这里可以根据扫码结果进行相应处理
    // 比如商品条码、二维码等
    wx.showModal({
      title: '扫码结果',
      content: `扫码内容：${result}`,
      confirmText: '确定'
    })
  },

  // 批量发货
  onBatchShip() {
    wx.navigateTo({
      url: '/pages/merchant/orders/batch-ship'
    })
  },

  // 导出数据
  onExportData() {
    wx.showActionSheet({
      itemList: ['导出订单数据', '导出商品数据', '导出销售报表'],
      success: (res) => {
        const types = ['orders', 'products', 'sales']
        this.exportData(types[res.tapIndex])
      }
    })
  },

  // 执行数据导出
  exportData(type) {
    wx.showLoading({ title: '导出中...' })
    
    wx.cloud.callFunction({
      name: 'exportMerchantData',
      data: {
        merchantId: app.globalData.merchantInfo._id,
        type: type
      }
    }).then(res => {
      wx.hideLoading()
      
      if (res.result.success) {
        wx.showModal({
          title: '导出成功',
          content: '数据已导出，请查看文件管理器',
          confirmText: '确定'
        })
      } else {
        wx.showToast({
          title: res.result.message || '导出失败',
          icon: 'none'
        })
      }
    }).catch(err => {
      wx.hideLoading()
      console.error('导出数据失败:', err)
      wx.showToast({
        title: '导出失败',
        icon: 'none'
      })
    })
  },

  // 查看全部待处理
  onViewAllPending() {
    wx.navigateTo({
      url: '/pages/merchant/pending/pending'
    })
  },

  // 待处理事项点击
  onPendingItemTap(e) {
    const item = e.currentTarget.dataset.item
    
    switch (item.type) {
      case 'order':
        wx.navigateTo({
          url: '/pages/merchant/orders/orders?status=pending'
        })
        break
      case 'stock':
        wx.navigateTo({
          url: '/pages/merchant/products/products?filter=lowStock'
        })
        break
      case 'refund':
        wx.navigateTo({
          url: '/pages/merchant/orders/orders?status=refund'
        })
        break
      default:
        break
    }
  },

  // 图表周期切换
  onChartPeriodChange(e) {
    const period = e.currentTarget.dataset.period
    this.setData({ chartPeriod: period })
    
    // 重新加载图表数据
    this.loadChartData(period)
  },

  // 加载图表数据
  loadChartData(period) {
    wx.cloud.callFunction({
      name: 'getMerchantChart',
      data: {
        merchantId: app.globalData.merchantInfo._id,
        period: period
      }
    }).then(res => {
      if (res.result.success) {
        // 更新图表数据
        console.log('图表数据:', res.result.data)
      }
    }).catch(err => {
      console.error('加载图表数据失败:', err)
    })
  },

  // 底部导航点击
  onNavTap(e) {
    const page = e.currentTarget.dataset.page
    
    switch (page) {
      case 'dashboard':
        // 当前页面，不需要跳转
        break
      case 'orders':
        wx.navigateTo({
          url: '/pages/merchant/orders/orders'
        })
        break
      case 'products':
        wx.navigateTo({
          url: '/pages/merchant/products/products'
        })
        break
      case 'profile':
        wx.navigateTo({
          url: '/pages/merchant/profile/profile'
        })
        break
      default:
        break
    }
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.loadDashboardData()
    wx.stopPullDownRefresh()
  },

  // 页面分享
  onShareAppMessage() {
    return {
      title: '山生果物商家后台',
      path: '/pages/merchant/login',
      imageUrl: '/images/share-merchant.png'
    }
  }
})