// pages/profile/profile.js
const app = getApp()

Page({
  /**
   * 页面的初始数据
   */
  data: {
    userInfo: null
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    this.loadUserInfo()
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {
    this.loadUserInfo()
  },

  /**
   * 加载用户信息
   */
  loadUserInfo() {
    if (app.globalData.isLogin && app.globalData.userInfo) {
      this.setData({
        userInfo: app.globalData.userInfo
      })
    } else {
      this.setData({
        userInfo: null
      })
    }
  },

  /**
   * 跳转到登录页面
   */
  onGoLogin() {
    wx.navigateTo({
      url: '/pages/login/login'
    })
  },

  /**
   * 跳转到收货地址页面
   */
  onGoAddress() {
    wx.navigateTo({
      url: '/pages/address/address'
    })
  },

  /**
   * 跳转到订单页面
   */
  onGoOrders() {
    wx.switchTab({
      url: '/pages/order/order'
    })
  },

  /**
   * 联系客服
   */
  onContactService() {
    wx.showActionSheet({
      itemList: ['拨打客服电话', '复制客服微信'],
      success: (res) => {
        if (res.tapIndex === 0) {
          wx.makePhoneCall({
            phoneNumber: '400-123-4567'
          })
        } else if (res.tapIndex === 1) {
          wx.setClipboardData({
            data: 'shanshengguowu',
            success: () => {
              wx.showToast({
                title: '客服微信已复制',
                icon: 'success'
              })
            }
          })
        }
      }
    })
  },

  /**
   * 关于我们
   */
  onAbout() {
    wx.showModal({
      title: '关于山生果物',
      content: '山生果物致力于为用户提供新鲜优质的水果产品，支持自提、跑腿、快递多种配送方式，让您享受便捷的购物体验。',
      showCancel: false,
      confirmText: '知道了'
    })
  },

  /**
   * 退出登录
   */
  onLogout() {
    wx.showModal({
      title: '确认退出',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          // 调用 app.js 中的退出登录方法
          app.logout()
        }
      }
    })
  },

  /**
   * 商家登录入口
   */
  onMerchantLogin() {
    wx.navigateTo({
      url: '/pages/merchant/login'
    })
  }
})